"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as signalR from "@microsoft/signalr";
import { getChallengeById } from "@/entities/challenge";
import {
  Champion,
  ChampionClass,
  championMatchesFilterClass,
} from "@/entities/champion";
import {
  ArenaItem,
  generateCoherentArenaBuild,
  GeneratedArenaBuild,
} from "@/entities/item";
import { MatchOutcome, MatchRecord } from "@/entities/match";
import {
  createPlayerMap,
  DEFAULT_REROLLS,
  PLAYERS,
  PlayerConfig,
  PlayerId,
} from "@/entities/player";
import { StorageMode } from "@/entities/room";
import { getSlotTheme, SessionRoomDto, SurpriseEventId } from "@/entities/session";
import { PRIVATE_TOKEN_STORAGE_KEY } from "@/features/auth";
import type {
  ChairClaimMap,
  SurprisePlayerBuildEntry,
} from "@/features/challenge-mode";
import { buildRouletteStrip, SpinJob } from "@/features/roulette";
import {
  createArenaHubConnection,
  getBackendUrl,
  isBackendConfigured,
} from "@/shared/api/backend";
import { soundEngine } from "@/shared/lib/sound";
import {
  readLocalJson,
  removeLocalKey,
  writeLocalJson,
} from "@/shared/lib/storage";

const PRIVATE_ROOM_CODE = "AMIGOS";
const FILTERS_STORAGE_KEY = "lol-arena-filters-v1";

type AuthStatus = "checking" | "unauthenticated" | "authenticated";

interface StoredFilters {
  excludedClasses?: ChampionClass[];
  excludedChampionIds?: string[];
}

function isPlayerId(slotId: string | null | undefined): slotId is PlayerId {
  return slotId === "kim" || slotId === "edinho" || slotId === "joao";
}

export function useArenaRoom() {
  const [authStatus, setAuthStatus] = useState<AuthStatus>("checking");
  const [authToken, setAuthToken] = useState<string | null>(null);

  const [champions, setChampions] = useState<Champion[]>([]);
  const [loadingChamps, setLoadingChamps] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const storageMode: StorageMode = "cloud";

  // Filtros sincronizados via SignalR e cacheados no localStorage
  const [excludedClasses, setExcludedClasses] = useState<ChampionClass[]>([]);
  const [excludedChampionIds, setExcludedChampionIds] = useState<string[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Historico de partidas persistido no PostgreSQL via API C#
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [matchNote, setMatchNote] = useState("");
  const [savingMatch, setSavingMatch] = useState(false);
  const [savedComboKey, setSavedComboKey] = useState<string | null>(null);

  const [soundOn, setSoundOn] = useState(true);

  const [currentChamps, setCurrentChamps] = useState<
    Record<PlayerId, Champion | null>
  >(() => createPlayerMap<Champion | null>(() => null));

  const [history, setHistory] = useState<Record<PlayerId, Champion[]>>(() =>
    createPlayerMap<Champion[]>(() => [])
  );

  const [rerolls, setRerolls] = useState<Record<PlayerId, number>>(() =>
    createPlayerMap(() => DEFAULT_REROLLS)
  );

  const [spinJobs, setSpinJobs] = useState<Record<PlayerId, SpinJob | null>>(
    () => createPlayerMap<SpinJob | null>(() => null)
  );

  const [spinning, setSpinning] = useState<Record<PlayerId, boolean>>(() =>
    createPlayerMap(() => false)
  );

  const [focusedPlayerId, setFocusedPlayerId] = useState<PlayerId | null>(null);
  const [activeChallengeId, setActiveChallengeId] = useState<string | null>(
    null
  );
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [splashPreview, setSplashPreview] = useState<{
    player: PlayerConfig;
    champion: Champion;
  } | null>(null);

  // Identidade ao vivo (quem ja escolheu some da lista pros outros)
  const [connectedSlots, setConnectedSlots] = useState<
    Record<PlayerId, boolean>
  >(() => createPlayerMap(() => false));
  const [myPlayerId, setMyPlayerId] = useState<PlayerId | null>(null);
  const [isSpectator, setIsSpectator] = useState(false);
  const [claimingIdentity, setClaimingIdentity] = useState(false);
  const [identityError, setIdentityError] = useState<string | null>(null);

  // Eventos Surpresa (Bigorna, Troca de Cadeiras, Build Forcada, Troca de Papel)
  const [itemsCatalog, setItemsCatalog] = useState<ArenaItem[]>([]);
  const [buildSeed, setBuildSeed] = useState<string>("init");
  const [activeSurpriseEvent, setActiveSurpriseEvent] =
    useState<SurpriseEventId | null>(null);
  const [dictatorSlotId, setDictatorSlotId] = useState<string | null>(null);
  const [showSurpriseModal, setShowSurpriseModal] = useState(false);
  const [showSurpriseBanner, setShowSurpriseBanner] = useState(true);
  const [chairChampions, setChairChampions] = useState<Champion[]>([]);
  const [chairClaims, setChairClaims] = useState<ChairClaimMap>({});

  const connectionRef = useRef<signalR.HubConnection | null>(null);
  const jobCounterRef = useRef(1);
  const lastSpinEventIdRef = useRef<string | null>(null);
  const championsRef = useRef<Champion[]>([]);
  const myPlayerIdRef = useRef<PlayerId | null>(null);
  const currentChampsRef = useRef<Record<PlayerId, Champion | null>>(
    createPlayerMap<Champion | null>(() => null)
  );
  const pendingSurpriseRef = useRef<SurpriseEventId | null>(null);
  const surpriseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastChairClaimCountRef = useRef(0);

  useEffect(() => {
    myPlayerIdRef.current = myPlayerId;
  }, [myPlayerId]);

  useEffect(() => {
    currentChampsRef.current = currentChamps;
  }, [currentChamps]);

  // Pre-fetch catalogo de itens do Arena para Build Forcada & Troca de Papel
  useEffect(() => {
    let cancelled = false;
    fetch("/api/items")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: ArenaItem[] } | null) => {
        if (!cancelled && Array.isArray(data?.items)) {
          setItemsCatalog(data.items);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const showTempWarning = useCallback((msg: string) => {
    setWarningMsg(msg);
    setTimeout(() => {
      setWarningMsg((curr) => (curr === msg ? null : curr));
    }, 4500);
  }, []);

  // Aplica o estado recebido do SignalR (slots, filtros, desafio e evento de giro)
  const applyRoomUpdate = useCallback((next: SessionRoomDto, initial = false) => {
    const nextHistory = createPlayerMap<Champion[]>(() => []);
    const nextRerolls = createPlayerMap(() => DEFAULT_REROLLS);
    const nextChamps = createPlayerMap<Champion | null>(() => null);
    const nextConnected = createPlayerMap(() => false);

    for (const slot of next.slots) {
      if (!isPlayerId(slot.slotId)) continue;
      nextHistory[slot.slotId] = Array.isArray(slot.history) ? slot.history : [];
      nextRerolls[slot.slotId] =
        typeof slot.rerollsLeft === "number" ? slot.rerollsLeft : DEFAULT_REROLLS;
      nextChamps[slot.slotId] = slot.currentChampion ?? null;
      nextConnected[slot.slotId] = Boolean(slot.isConnected);
    }

    setConnectedSlots(nextConnected);
    setHistory(nextHistory);
    setRerolls(nextRerolls);
    setFocusedPlayerId(isPlayerId(next.focusedSlotId) ? next.focusedSlotId : null);
    setActiveChallengeId(next.activeChallengeId ?? null);

    if (next.filters) {
      setExcludedClasses(next.filters.excludedClasses || []);
      setExcludedChampionIds(next.filters.excludedChampionIds || []);
      writeLocalJson(FILTERS_STORAGE_KEY, next.filters);
    }

    if (next.surpriseEventSeed) {
      setBuildSeed(next.surpriseEventSeed);
    }

    if (initial) {
      lastSpinEventIdRef.current = next.lastSpinEvent?.eventId ?? null;
      if (next.surpriseEventSeed || next.lastSpinEvent?.eventId) {
        setBuildSeed(
          next.surpriseEventSeed ?? next.lastSpinEvent?.eventId ?? "init"
        );
      }
      setCurrentChamps(nextChamps);
      if (next.activeSurpriseEvent) {
        setActiveSurpriseEvent(next.activeSurpriseEvent);
        setDictatorSlotId(next.dictatorSlotId ?? null);
        setShowSurpriseBanner(true);
      }
      return;
    }

    const spinEvt = next.lastSpinEvent;
    if (spinEvt && spinEvt.eventId !== lastSpinEventIdRef.current) {
      lastSpinEventIdRef.current = spinEvt.eventId;
      const pool = championsRef.current;
      setSavedComboKey(null);
      setMatchNote("");

      if (spinEvt.type === "all") {
        if (surpriseTimerRef.current) clearTimeout(surpriseTimerRef.current);
        setBuildSeed(next.surpriseEventSeed ?? spinEvt.eventId);
        setShowSurpriseModal(false);
        setShowSurpriseBanner(true);
        setActiveSurpriseEvent(null);
        setDictatorSlotId(next.dictatorSlotId ?? null);
        setChairChampions([]);
        setChairClaims({});
        lastChairClaimCountRef.current = 0;

        // O Ditador nao usa roleta: abre direto os 3 campeoes aleatorios pro Ditador escolher!
        if (spinEvt.surpriseEvent === "dictator") {
          pendingSurpriseRef.current = null;
          const rolled = (["kim", "edinho", "joao"] as PlayerId[])
            .map((pid) => spinEvt.winners[pid])
            .filter((c): c is Champion => Boolean(c));
          setCurrentChamps(nextChamps);
          setChairChampions(rolled);
          setActiveSurpriseEvent("dictator");
          setShowSurpriseModal(true);
          soundEngine.playSurpriseAnvil();
          return;
        }

        soundEngine.playRollStart();
        pendingSurpriseRef.current = spinEvt.surpriseEvent ?? null;

        const durations = [2500, 3350, 4200];
        const nextJobs = createPlayerMap<SpinJob | null>(() => null);
        const nextSpinning = createPlayerMap(() => false);

        (["kim", "edinho", "joao"] as PlayerId[]).forEach((pid, idx) => {
          const winner = spinEvt.winners[pid];
          if (!winner) return;
          const stripLen = 30 + idx * 6;
          const targetIdx = stripLen - 4;
          nextJobs[pid] = {
            id: jobCounterRef.current++,
            strip: buildRouletteStrip(
              pool.length > 0 ? pool : [winner],
              winner,
              stripLen,
              targetIdx
            ),
            targetIndex: targetIdx,
            winner,
            durationMs: durations[idx],
          };
          nextSpinning[pid] = true;
        });

        setSpinJobs(nextJobs);
        setSpinning(nextSpinning);
      } else if (spinEvt.type === "solo" && isPlayerId(spinEvt.slotId)) {
        const pid = spinEvt.slotId;
        const winner = spinEvt.winners[pid];
        if (winner) {
          setSpinJobs((prev) => ({
            ...prev,
            [pid]: {
              id: jobCounterRef.current++,
              strip: buildRouletteStrip(
                pool.length > 0 ? pool : [winner],
                winner,
                32,
                28
              ),
              targetIndex: 28,
              winner,
              durationMs: 2800,
            },
          }));
          setSpinning((prev) => ({ ...prev, [pid]: true }));
        }
      }
      return;
    }

    setCurrentChamps(nextChamps);

    if (next.activeSurpriseEvent === null) {
      setShowSurpriseModal(false);
      setShowSurpriseBanner(false);
      setActiveSurpriseEvent(null);
      setDictatorSlotId(null);
      setChairChampions([]);
      setChairClaims({});
      lastChairClaimCountRef.current = 0;
    } else if (
      next.activeSurpriseEvent === "musical-chairs" ||
      next.activeSurpriseEvent === "dictator"
    ) {
      if (next.dictatorSlotId !== undefined) {
        setDictatorSlotId(next.dictatorSlotId ?? null);
      }
      if (Array.isArray(next.chairChampions) && next.chairChampions.length > 0) {
        setChairChampions(next.chairChampions);
      }
      if (next.chairClaims) {
        const mapped: ChairClaimMap = {};
        const entries = Object.entries(next.chairClaims);
        for (const [champId, claim] of entries) {
          mapped[champId] = {
            slotId: claim.slotId,
            playerName: claim.playerName,
            accentHex: getSlotTheme(claim.slotIndex).accentHex,
          };
        }
        if (entries.length > lastChairClaimCountRef.current) {
          soundEngine.playLockIn(entries.length - 1);
        }
        lastChairClaimCountRef.current = entries.length;
        setChairClaims(mapped);
      }
    }
  }, []);

  // Verifica sessao salva no localStorage contra /api/auth/verify no backend C#
  useEffect(() => {
    let active = true;

    async function verifyStoredToken() {
      if (!isBackendConfigured()) {
        if (active) setAuthStatus("unauthenticated");
        return;
      }

      const stored = readLocalJson<string>(PRIVATE_TOKEN_STORAGE_KEY);
      if (!stored) {
        if (active) setAuthStatus("unauthenticated");
        return;
      }

      try {
        const res = await fetch(`${getBackendUrl()}/api/auth/verify`, {
          headers: { Authorization: `Bearer ${stored}` },
        });
        const data = (res.ok ? await res.json() : { authenticated: false }) as {
          authenticated?: boolean;
        };
        if (!active) return;

        if (data.authenticated) {
          setAuthToken(stored);
          setAuthStatus("authenticated");
        } else {
          removeLocalKey(PRIVATE_TOKEN_STORAGE_KEY);
          setAuthStatus("unauthenticated");
        }
      } catch {
        if (active) setAuthStatus("unauthenticated");
      }
    }

    verifyStoredToken();

    return () => {
      active = false;
    };
  }, []);

  // Carrega campeoes, historico do PostgreSQL e abre conexao SignalR na sala AMIGOS
  useEffect(() => {
    if (authStatus !== "authenticated" || !authToken || !isBackendConfigured()) {
      return;
    }

    let cancelled = false;
    const baseUrl = getBackendUrl();

    async function connectPrivateRoom() {
      setLoadingChamps(true);
      setLoadError(null);

      try {
        const [champsRes, matchesRes] = await Promise.all([
          fetch(`${baseUrl}/api/champions`),
          fetch(`${baseUrl}/api/matches`, {
            headers: { Authorization: `Bearer ${authToken}` },
          }),
        ]);

        if (cancelled) return;

        if (matchesRes.status === 401) {
          removeLocalKey(PRIVATE_TOKEN_STORAGE_KEY);
          setAuthToken(null);
          setAuthStatus("unauthenticated");
          return;
        }

        if (!champsRes.ok) {
          throw new Error("Erro ao carregar campeões");
        }

        const champsData = (await champsRes.json()) as {
          champions: Champion[];
        };
        championsRef.current = champsData.champions;
        setChampions(champsData.champions);

        if (matchesRes.ok) {
          const mData = (await matchesRes.json()) as {
            matches?: MatchRecord[];
          };
          if (Array.isArray(mData.matches)) {
            setMatches(mData.matches);
          }
        }

        const connection = createArenaHubConnection();
        connectionRef.current = connection;

        connection.on("RoomUpdated", (updated: SessionRoomDto) => {
          if (!cancelled) applyRoomUpdate(updated, false);
        });

        connection.on("MatchesUpdated", (updatedMatches: MatchRecord[]) => {
          if (!cancelled && Array.isArray(updatedMatches)) {
            setMatches(updatedMatches);
          }
        });

        connection.onreconnected(async () => {
          try {
            const rejoined = await connection.invoke<SessionRoomDto>(
              "JoinSession",
              PRIVATE_ROOM_CODE,
              null,
              authToken
            );
            if (!cancelled) applyRoomUpdate(rejoined, true);
            if (!cancelled && myPlayerIdRef.current) {
              await connection.invoke(
                "ClaimSlot",
                PRIVATE_ROOM_CODE,
                myPlayerIdRef.current
              );
            }
          } catch {
            // Reconexao silenciosa
          }
        });

        await connection.start();
        if (cancelled) {
          await connection.stop();
          return;
        }

        const initialRoom = await connection.invoke<SessionRoomDto>(
          "JoinSession",
          PRIVATE_ROOM_CODE,
          null,
          authToken
        );
        if (cancelled) return;

        // Se a sala no servidor estiver sem filtros apos um reinicio, restaura do cache local
        const serverHasFilters =
          (initialRoom.filters?.excludedClasses?.length ?? 0) > 0 ||
          (initialRoom.filters?.excludedChampionIds?.length ?? 0) > 0;
        if (!serverHasFilters) {
          const localFilters = readLocalJson<StoredFilters>(FILTERS_STORAGE_KEY);
          if (
            localFilters &&
            ((localFilters.excludedClasses?.length ?? 0) > 0 ||
              (localFilters.excludedChampionIds?.length ?? 0) > 0)
          ) {
            await connection.invoke("UpdateFilters", PRIVATE_ROOM_CODE, {
              excludedClasses: localFilters.excludedClasses ?? [],
              excludedChampionIds: localFilters.excludedChampionIds ?? [],
            });
          }
        }

        applyRoomUpdate(initialRoom, true);
      } catch {
        if (!cancelled) {
          setLoadError(
            "Não foi possível conectar ao servidor Bravery. Tente recarregar."
          );
        }
      } finally {
        if (!cancelled) setLoadingChamps(false);
      }
    }

    connectPrivateRoom();

    return () => {
      cancelled = true;
      const conn = connectionRef.current;
      connectionRef.current = null;
      if (conn) {
        conn.stop().catch(() => {});
      }
    };
  }, [applyRoomUpdate, authStatus, authToken]);

  const activeChallenge = useMemo(
    () => getChallengeById(activeChallengeId),
    [activeChallengeId]
  );

  const availableChampions = useMemo(() => {
    const champSet = new Set(excludedChampionIds);

    if (activeChallenge) {
      const challengePool = champions.filter((c) => activeChallenge.allows(c));
      const withUserBans = challengePool.filter((c) => {
        if (champSet.has(c.id)) return false;
        if (excludedClasses.some((cls) => championMatchesFilterClass(c, cls)))
          return false;
        return true;
      });
      if (withUserBans.length < 3) {
        return challengePool.filter((c) => !champSet.has(c.id));
      }
      return withUserBans;
    }

    return champions.filter((c) => {
      if (champSet.has(c.id)) return false;
      if (excludedClasses.some((cls) => championMatchesFilterClass(c, cls)))
        return false;
      return true;
    });
  }, [activeChallenge, champions, excludedClasses, excludedChampionIds]);

  const anySpinning = spinning.kim || spinning.edinho || spinning.joao;

  const allThreePicked = Boolean(
    currentChamps.kim && currentChamps.edinho && currentChamps.joao
  );

  const currentComboKey = allThreePicked
    ? `${currentChamps.kim!.id}-${currentChamps.edinho!.id}-${currentChamps.joao!.id}`
    : null;

  const alreadyRecordedThisCombo =
    currentComboKey !== null && savedComboKey === currentComboKey;

  const invokeHub = useCallback(
    async (method: string, ...args: unknown[]) => {
      const conn = connectionRef.current;
      if (!conn || conn.state !== signalR.HubConnectionState.Connected) {
        showTempWarning("Conexão ao vivo perdida. Tentando reconectar...");
        return;
      }
      try {
        await conn.invoke(method, ...args);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Erro ao executar ação na sala.";
        showTempWarning(message.replace(/^.*HubException:\s*/i, ""));
      }
    },
    [showTempWarning]
  );

  const handleRollAll = useCallback(() => {
    if (anySpinning) return;
    invokeHub("RollAll", PRIVATE_ROOM_CODE);
  }, [anySpinning, invokeHub]);

  const handleRollSolo = useCallback(
    (playerId: PlayerId) => {
      if (spinning[playerId]) return;
      invokeHub("RollSolo", PRIVATE_ROOM_CODE, playerId, false);
    },
    [invokeHub, spinning]
  );

  const handleReroll = useCallback(
    (playerId: PlayerId) => {
      if (spinning[playerId] || rerolls[playerId] <= 0) return;
      invokeHub("RollSolo", PRIVATE_ROOM_CODE, playerId, true);
    },
    [invokeHub, rerolls, spinning]
  );

  const handleSpinComplete = useCallback(
    (playerId: PlayerId, winner: Champion) => {
      setCurrentChamps((prev) => {
        const updated = { ...prev, [playerId]: winner };
        currentChampsRef.current = updated;
        return updated;
      });
      setSpinning((prev) => {
        const next = { ...prev, [playerId]: false };
        const stillSpinning = Object.values(next).some(Boolean);
        if (!stillSpinning && pendingSurpriseRef.current) {
          const triggered = pendingSurpriseRef.current;
          pendingSurpriseRef.current = null;
          if (surpriseTimerRef.current) clearTimeout(surpriseTimerRef.current);
          surpriseTimerRef.current = setTimeout(() => {
            const champs = currentChampsRef.current;
            if (triggered === "musical-chairs") {
              setChairChampions(
                PLAYERS.map((p) => champs[p.id]).filter((c): c is Champion =>
                  Boolean(c)
                )
              );
              setChairClaims({});
            }
            soundEngine.playSurpriseAnvil();
            setActiveSurpriseEvent(triggered);
            setShowSurpriseBanner(true);
            setShowSurpriseModal(true);
          }, 550);
        }
        return next;
      });
    },
    []
  );

  const handleClaimIdentity = useCallback(async (playerId: PlayerId) => {
    const conn = connectionRef.current;
    if (!conn || conn.state !== signalR.HubConnectionState.Connected) {
      setIdentityError("Conexão ao vivo ainda não está pronta. Tente novamente.");
      return;
    }
    setClaimingIdentity(true);
    setIdentityError(null);
    try {
      await conn.invoke("ClaimSlot", PRIVATE_ROOM_CODE, playerId);
      setMyPlayerId(playerId);
      setIsSpectator(false);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Este jogador já foi escolhido.";
      setIdentityError(msg.replace(/^.*HubException:\s*/i, ""));
    } finally {
      setClaimingIdentity(false);
    }
  }, []);

  const handleSwitchIdentity = useCallback(async () => {
    const conn = connectionRef.current;
    if (conn && conn.state === signalR.HubConnectionState.Connected) {
      try {
        await conn.invoke("ReleaseSlot", PRIVATE_ROOM_CODE);
      } catch {
        // Ignora erro ao liberar
      }
    }
    setMyPlayerId(null);
    setIsSpectator(false);
    setIdentityError(null);
  }, []);

  const handleClaimChair = useCallback(
    (championId: string) => {
      if (!myPlayerId) {
        showTempWarning("Escolha quem você é primeiro para pegar um campeão!");
        return;
      }
      invokeHub("ClaimChairChampion", PRIVATE_ROOM_CODE, championId, myPlayerId);
    },
    [invokeHub, myPlayerId, showTempWarning]
  );

  const handleAssignDictator = useCallback(
    (championId: string, targetSlotId: string) => {
      if (!myPlayerId) {
        showTempWarning("Escolha quem você é primeiro!");
        return;
      }
      invokeHub(
        "AssignDictatorChampion",
        PRIVATE_ROOM_CODE,
        championId,
        targetSlotId,
        myPlayerId
      );
    },
    [invokeHub, myPlayerId, showTempWarning]
  );

  // Builds deterministicas (iguais pra todos na sala e reativas mesmo se /api/items carregar depois)
  const lockedBuilds = useMemo(() => {
    if (activeSurpriseEvent !== "forced-build" || itemsCatalog.length === 0) {
      return {} as Partial<Record<PlayerId, GeneratedArenaBuild>>;
    }
    const result: Partial<Record<PlayerId, GeneratedArenaBuild>> = {};
    for (const p of PLAYERS) {
      const champ = currentChamps[p.id];
      if (champ) {
        result[p.id] = generateCoherentArenaBuild(
          champ,
          itemsCatalog,
          "coherent",
          `${buildSeed}:${p.id}:${champ.id}`
        );
      }
    }
    return result;
  }, [activeSurpriseEvent, buildSeed, currentChamps, itemsCatalog]);

  const surprisePlayerBuilds: SurprisePlayerBuildEntry[] = useMemo(() => {
    return PLAYERS.filter((p) => Boolean(currentChamps[p.id])).map((p) => ({
      slotId: p.id,
      playerName: p.name,
      accentHex: p.accentHex,
      champion: currentChamps[p.id]!,
      build: lockedBuilds[p.id] ?? null,
    }));
  }, [currentChamps, lockedBuilds]);

  const handleRecordMatch = useCallback(
    async (outcome: MatchOutcome) => {
      if (
        !currentChamps.kim ||
        !currentChamps.edinho ||
        !currentChamps.joao ||
        !authToken ||
        savingMatch
      ) {
        return;
      }

      setSavingMatch(true);
      try {
        const res = await fetch(`${getBackendUrl()}/api/matches`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            outcome,
            note: matchNote.trim() || null,
            picks: {
              kim: {
                id: currentChamps.kim.id,
                name: currentChamps.kim.name,
                icon: currentChamps.kim.icon,
                tags: currentChamps.kim.tags,
              },
              edinho: {
                id: currentChamps.edinho.id,
                name: currentChamps.edinho.name,
                icon: currentChamps.edinho.icon,
                tags: currentChamps.edinho.tags,
              },
              joao: {
                id: currentChamps.joao.id,
                name: currentChamps.joao.name,
                icon: currentChamps.joao.icon,
                tags: currentChamps.joao.tags,
              },
            },
          }),
        });

        if (!res.ok) {
          throw new Error("Falha ao registrar partida");
        }

        const data = (await res.json()) as { matches?: MatchRecord[] };
        if (Array.isArray(data.matches)) {
          setMatches(data.matches);
        }
        setSavedComboKey(currentComboKey);
        setMatchNote("");
      } catch {
        showTempWarning("Não foi possível salvar a partida. Tente novamente.");
      } finally {
        setSavingMatch(false);
      }
    },
    [
      authToken,
      currentChamps,
      currentComboKey,
      matchNote,
      savingMatch,
      showTempWarning,
    ]
  );

  const handleDeleteMatch = useCallback(
    async (id: string) => {
      if (!authToken) return;
      try {
        const res = await fetch(
          `${getBackendUrl()}/api/matches/${encodeURIComponent(id)}`,
          {
            method: "DELETE",
            headers: { Authorization: `Bearer ${authToken}` },
          }
        );
        if (res.ok) {
          const data = (await res.json()) as { matches?: MatchRecord[] };
          if (Array.isArray(data.matches)) {
            setMatches(data.matches);
          }
        }
      } catch {
        // Ignora erro transitorio de rede
      }
    },
    [authToken]
  );

  const handleClearAllMatches = useCallback(async () => {
    if (!authToken) return;
    try {
      const res = await fetch(`${getBackendUrl()}/api/matches`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        setMatches([]);
      }
    } catch {
      // Ignora erro transitorio de rede
    }
  }, [authToken]);

  const handleNewMatch = useCallback(() => {
    if (anySpinning) return;
    setSavedComboKey(null);
    setMatchNote("");
    invokeHub("ClearTable", PRIVATE_ROOM_CODE);
  }, [anySpinning, invokeHub]);

  const handleSetFocusedPlayer = useCallback(
    (playerId: PlayerId | null) => {
      setFocusedPlayerId(playerId);
      invokeHub("SetFocusedSlot", PRIVATE_ROOM_CODE, playerId);
    },
    [invokeHub]
  );

  const handleToggleChallengeMode = useCallback(() => {
    if (anySpinning) return;
    if (activeChallengeId) {
      invokeHub("SetChallenge", PRIVATE_ROOM_CODE, null);
    } else {
      invokeHub("ShuffleChallenge", PRIVATE_ROOM_CODE);
    }
  }, [activeChallengeId, anySpinning, invokeHub]);

  const handleShuffleChallenge = useCallback(() => {
    if (anySpinning) return;
    invokeHub("ShuffleChallenge", PRIVATE_ROOM_CODE);
  }, [anySpinning, invokeHub]);

  const handleToggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      return next;
    });
  }, []);

  const handleLogout = useCallback(() => {
    removeLocalKey(PRIVATE_TOKEN_STORAGE_KEY);
    setAuthToken(null);
    setAuthStatus("unauthenticated");
    setChampions([]);
    setMatches([]);
    connectionRef.current?.stop().catch(() => {});
  }, []);

  const handleLoginSuccess = useCallback((token: string) => {
    setAuthToken(token);
    setAuthStatus("authenticated");
  }, []);

  const syncFilters = useCallback(
    (nextClasses: ChampionClass[], nextChamps: string[]) => {
      setExcludedClasses(nextClasses);
      setExcludedChampionIds(nextChamps);
      writeLocalJson(FILTERS_STORAGE_KEY, {
        excludedClasses: nextClasses,
        excludedChampionIds: nextChamps,
      });
      invokeHub("UpdateFilters", PRIVATE_ROOM_CODE, {
        excludedClasses: nextClasses,
        excludedChampionIds: nextChamps,
      });
    },
    [invokeHub]
  );

  const handleToggleClass = useCallback(
    (cls: ChampionClass) => {
      const next = excludedClasses.includes(cls)
        ? excludedClasses.filter((c) => c !== cls)
        : [...excludedClasses, cls];
      syncFilters(next, excludedChampionIds);
    },
    [excludedChampionIds, excludedClasses, syncFilters]
  );

  const handleToggleChampion = useCallback(
    (champId: string) => {
      const next = excludedChampionIds.includes(champId)
        ? excludedChampionIds.filter((id) => id !== champId)
        : [...excludedChampionIds, champId];
      syncFilters(excludedClasses, next);
    },
    [excludedChampionIds, excludedClasses, syncFilters]
  );

  const handleClearFilters = useCallback(() => {
    syncFilters([], []);
  }, [syncFilters]);

  const handleImportFilters = useCallback(
    (classes: ChampionClass[], champIds: string[]) => {
      syncFilters(classes, champIds);
    },
    [syncFilters]
  );

  return {
    authStatus,
    champions,
    loadingChamps,
    loadError,
    storageMode,
    excludedClasses,
    excludedChampionIds,
    totalExcludedFilters: excludedClasses.length + excludedChampionIds.length,
    drawerOpen,
    setDrawerOpen,
    matches,
    matchNote,
    setMatchNote,
    savingMatch,
    alreadyRecordedThisCombo,
    soundOn,
    currentChamps,
    history,
    rerolls,
    spinJobs,
    spinning,
    anySpinning,
    allThreePicked,
    focusedPlayerId,
    setFocusedPlayerId: handleSetFocusedPlayer,
    activeChallenge,
    availableChampions,
    warningMsg,
    splashPreview,
    setSplashPreview,
    connectedSlots,
    myPlayerId,
    isSpectator,
    setIsSpectator,
    claimingIdentity,
    identityError,
    handleClaimIdentity,
    handleSwitchIdentity,
    activeSurpriseEvent,
    dictatorSlotId,
    showSurpriseModal,
    setShowSurpriseModal,
    showSurpriseBanner,
    lockedBuilds,
    surprisePlayerBuilds,
    chairChampions,
    chairClaims,
    handleClaimChair,
    handleAssignDictator,
    dismissSurpriseEvent: () => {
      setShowSurpriseModal(false);
      setShowSurpriseBanner(false);
    },
    handleLoginSuccess,
    handleLogout,
    handleRollAll,
    handleRollSolo,
    handleReroll,
    handleSpinComplete,
    handleRecordMatch,
    handleDeleteMatch,
    handleClearAllMatches,
    handleNewMatch,
    handleToggleChallengeMode,
    handleShuffleChallenge,
    handleToggleSound,
    handleToggleClass,
    handleToggleChampion,
    handleClearFilters,
    handleImportFilters,
  };
}
