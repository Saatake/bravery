"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as signalR from "@microsoft/signalr";
import { getChallengeById, pickRandomChallenge } from "@/entities/challenge";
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
import { getSlotTheme, SessionRoomDto, SurpriseEventId } from "@/entities/session";
import type {
  ChairClaimMap,
  SurprisePlayerBuildEntry,
} from "@/features/challenge-mode";
import {
  buildRouletteStrip,
  RouletteSlotPlayer,
  SpinJob,
} from "@/features/roulette";
import {
  createArenaHubConnection,
  getBackendUrl,
  isBackendConfigured,
} from "@/shared/api/backend";
import { generateRandomNickname } from "@/shared/lib/random-name";
import { soundEngine } from "@/shared/lib/sound";
import { readSessionJson, writeSessionJson } from "@/shared/lib/storage";

const NICKNAME_STORAGE_KEY = "lol-arena-nickname-v1";
const DEFAULT_REROLLS = 2;
// Preview local: 100% de chance de disparar um evento surpresa, sorteando aleatoriamente entre os 4
const MOCK_SURPRISE_CHANCE = 1.0;
const ALL_SURPRISE_EVENTS: SurpriseEventId[] = [
  "stat-anvils-only",
  "musical-chairs",
  "forced-build",
  "dictator",
];

function pickRandomSurpriseEvent(
  lastEvent?: SurpriseEventId | null
): SurpriseEventId {
  const pool = lastEvent
    ? ALL_SURPRISE_EVENTS.filter((e) => e !== lastEvent)
    : ALL_SURPRISE_EVENTS;
  return pool[Math.floor(Math.random() * pool.length)];
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function createInitialMockRoom(
  code: string,
  hostName: string
): SessionRoomDto {
  return {
    code,
    mode: "public",
    hasMatchHistory: false,
    updatedAt: Date.now(),
    slots: [
      {
        slotId: "slot-1",
        index: 0,
        playerName: hostName,
        isOccupied: true,
        isFixed: false,
        currentChampion: null,
        history: [],
        rerollsLeft: DEFAULT_REROLLS,
      },
      {
        slotId: "slot-2",
        index: 1,
        playerName: "Kim",
        isOccupied: true,
        isFixed: false,
        currentChampion: null,
        history: [],
        rerollsLeft: DEFAULT_REROLLS,
      },
      {
        slotId: "slot-3",
        index: 2,
        playerName: null,
        isOccupied: false,
        isFixed: false,
        currentChampion: null,
        history: [],
        rerollsLeft: DEFAULT_REROLLS,
      },
    ],
    focusedSlotId: null,
    activeChallengeId: null,
    filters: {
      excludedClasses: [],
      excludedChampionIds: [],
    },
    lastSpinEvent: null,
  };
}

export function useSessionRoom(rawCode: string, initialNameFromQuery?: string) {
  const code = rawCode.trim().toUpperCase();

  const backendReady = isBackendConfigured();
  const isMockMode = !backendReady;

  const [champions, setChampions] = useState<Champion[]>([]);
  const [room, setRoom] = useState<SessionRoomDto | null>(null);
  const [status, setStatus] = useState<
    "connecting" | "connected" | "not_found" | "error"
  >("connecting");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [splashPreview, setSplashPreview] = useState<{
    player: RouletteSlotPlayer;
    champion: Champion;
  } | null>(null);

  const [spinJobs, setSpinJobs] = useState<Record<string, SpinJob | null>>({});
  const [spinning, setSpinning] = useState<Record<string, boolean>>({});
  const [revealedChamps, setRevealedChamps] = useState<
    Record<string, Champion | null>
  >({});
  const [itemsCatalog, setItemsCatalog] = useState<ArenaItem[]>([]);
  const [buildSeed, setBuildSeed] = useState<string>("init");
  const [activeSurpriseEvent, setActiveSurpriseEvent] =
    useState<SurpriseEventId | null>(null);
  const [dictatorSlotId, setDictatorSlotId] = useState<string | null>(null);
  const [showSurpriseModal, setShowSurpriseModal] = useState(false);
  const [showSurpriseBanner, setShowSurpriseBanner] = useState(true);
  const [chairChampions, setChairChampions] = useState<Champion[]>([]);
  const [chairClaims, setChairClaims] = useState<ChairClaimMap>({});
  const [needsNickname, setNeedsNickname] = useState(false);
  const [myNickname, setMyNickname] = useState<string>("");

  const connectionRef = useRef<signalR.HubConnection | null>(null);
  const jobCounterRef = useRef(1);
  const lastSpinEventIdRef = useRef<string | null>(null);
  const championsRef = useRef<Champion[]>([]);
  const roomRef = useRef<SessionRoomDto | null>(null);
  const myNameRef = useRef<string | null>(null);
  const lastChairClaimCountRef = useRef(0);
  const lastSurpriseEventRef = useRef<SurpriseEventId | null>(null);
  const pendingSurpriseRef = useRef<SurpriseEventId | null>(null);
  const surpriseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    roomRef.current = room;
  }, [room]);

  // Pre-fetch Riot Arena items catalog once so Forced Build & Role Swap open instantaneously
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

  const applyRoomUpdate = useCallback((next: SessionRoomDto) => {
    setRoom(next);

    if (next.surpriseEventSeed) {
      setBuildSeed(next.surpriseEventSeed);
    }

    const spinEvt = next.lastSpinEvent;
    if (spinEvt && spinEvt.eventId !== lastSpinEventIdRef.current) {
      lastSpinEventIdRef.current = spinEvt.eventId;
      const pool = championsRef.current;

      soundEngine.playRollStart();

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
          const rolled = next.slots
            .map((s) => spinEvt.winners[s.slotId])
            .filter((c): c is Champion => Boolean(c));
          const synced: Record<string, Champion | null> = {};
          for (const slot of next.slots) {
            synced[slot.slotId] = slot.currentChampion;
          }
          setRevealedChamps(synced);
          setChairChampions(rolled);
          setActiveSurpriseEvent("dictator");
          setShowSurpriseModal(true);
          soundEngine.playSurpriseAnvil();
          return;
        }

        pendingSurpriseRef.current = spinEvt.surpriseEvent ?? null;

        const durations = [2500, 3350, 4200];
        const nextJobs: Record<string, SpinJob | null> = {};
        const nextSpinning: Record<string, boolean> = {};

        next.slots.forEach((slot, idx) => {
          const winner = spinEvt.winners[slot.slotId];
          if (winner) {
            const stripLen = 30 + idx * 6;
            const targetIdx = stripLen - 4;
            nextJobs[slot.slotId] = {
              id: jobCounterRef.current++,
              strip: buildRouletteStrip(
                pool.length > 0 ? pool : [winner],
                winner,
                stripLen,
                targetIdx
              ),
              targetIndex: targetIdx,
              winner,
              durationMs: durations[idx % durations.length],
            };
            nextSpinning[slot.slotId] = true;
          }
        });

        setSpinJobs(nextJobs);
        setSpinning(nextSpinning);
      } else if (spinEvt.type === "solo" && spinEvt.slotId) {
        const targetSlotId = spinEvt.slotId;
        const winner = spinEvt.winners[targetSlotId];
        if (winner) {
          setSpinJobs((prev) => ({
            ...prev,
            [targetSlotId]: {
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
          setSpinning((prev) => ({ ...prev, [targetSlotId]: true }));
        }
      }
      return;
    }

    const syncedChamps: Record<string, Champion | null> = {};
    for (const slot of next.slots) {
      syncedChamps[slot.slotId] = slot.currentChampion;
    }
    setRevealedChamps(syncedChamps);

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

  useEffect(() => {
    let cancelled = false;

    const storedName = readSessionJson<string>(NICKNAME_STORAGE_KEY);
    const hasExplicitName = Boolean(
      initialNameFromQuery?.trim() || storedName?.trim()
    );
    const chosenName =
      initialNameFromQuery?.trim() ||
      storedName?.trim() ||
      generateRandomNickname();
    myNameRef.current = chosenName;
    setMyNickname(chosenName);
    if (!hasExplicitName) {
      setNeedsNickname(true);
    } else {
      writeSessionJson(NICKNAME_STORAGE_KEY, chosenName);
    }

    if (isMockMode) {
      async function bootMock() {
        try {
          const champsRes = await fetch("/api/champions");
          if (cancelled) return;
          if (!champsRes.ok) {
            throw new Error("Falha ao carregar campeões.");
          }
          const champsData = (await champsRes.json()) as {
            champions: Champion[];
          };
          championsRef.current = champsData.champions;
          setChampions(champsData.champions);
          setRoom(createInitialMockRoom(code, chosenName));
          setStatus("connected");
        } catch {
          if (!cancelled) {
            setStatus("error");
            setErrorMsg("Não foi possível carregar os campeões da Riot.");
          }
        }
      }

      bootMock();
      return () => {
        cancelled = true;
      };
    }

    const baseUrl = getBackendUrl();

    async function connect() {
      try {
        const [champsRes, sessionRes] = await Promise.all([
          fetch(`${baseUrl}/api/champions`),
          fetch(`${baseUrl}/api/sessions/${encodeURIComponent(code)}`),
        ]);

        if (cancelled) return;

        if (sessionRes.status === 404) {
          setStatus("not_found");
          return;
        }

        if (!champsRes.ok || !sessionRes.ok) {
          throw new Error("Falha ao carregar dados da sessão.");
        }

        const champsData = (await champsRes.json()) as {
          champions: Champion[];
        };
        championsRef.current = champsData.champions;
        setChampions(champsData.champions);

        const connection = createArenaHubConnection();
        connectionRef.current = connection;

        connection.on("RoomUpdated", (updated: SessionRoomDto) => {
          if (!cancelled) {
            applyRoomUpdate(updated);
          }
        });

        connection.onreconnected(async () => {
          try {
            const rejoined = await connection.invoke<SessionRoomDto>(
              "JoinSession",
              code,
              chosenName,
              null
            );
            if (!cancelled) applyRoomUpdate(rejoined);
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
          code,
          chosenName,
          null
        );
        if (cancelled) return;

        lastSpinEventIdRef.current = initialRoom.lastSpinEvent?.eventId ?? null;
        if (initialRoom.surpriseEventSeed || initialRoom.lastSpinEvent?.eventId) {
          setBuildSeed(
            initialRoom.surpriseEventSeed ??
              initialRoom.lastSpinEvent?.eventId ??
              "init"
          );
        }
        if (initialRoom.activeSurpriseEvent) {
          setActiveSurpriseEvent(initialRoom.activeSurpriseEvent);
          setDictatorSlotId(initialRoom.dictatorSlotId ?? null);
          setShowSurpriseBanner(true);
        }
        const initialChamps: Record<string, Champion | null> = {};
        for (const slot of initialRoom.slots) {
          initialChamps[slot.slotId] = slot.currentChampion;
        }
        setRevealedChamps(initialChamps);
        setRoom(initialRoom);
        setStatus("connected");
      } catch {
        if (!cancelled) {
          setStatus("error");
          setErrorMsg(
            "Não foi possível conectar à sessão ao vivo. Verifique se o backend está online."
          );
        }
      }
    }

    connect();

    return () => {
      cancelled = true;
      const conn = connectionRef.current;
      connectionRef.current = null;
      if (conn) {
        conn.stop().catch(() => {});
      }
    };
  }, [applyRoomUpdate, code, initialNameFromQuery, isMockMode]);

  const activeChallenge = useMemo(
    () => getChallengeById(room?.activeChallengeId),
    [room?.activeChallengeId]
  );

  const availableChampions = useMemo(() => {
    const excludedClasses = room?.filters.excludedClasses ?? [];
    const excludedChampionIds = room?.filters.excludedChampionIds ?? [];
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
  }, [activeChallenge, champions, room?.filters]);

  const anySpinning = Object.values(spinning).some(Boolean);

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

  const handleSimulatePlayerJoin = useCallback(
    (slotIndex: number) => {
      if (!isMockMode || !room) return;
      const fallbackNames = ["Edinho", "Kim", "João Pedro"];
      const name = fallbackNames[slotIndex % fallbackNames.length];
      setRoom({
        ...room,
        slots: room.slots.map((s) =>
          s.index === slotIndex
            ? { ...s, isOccupied: true, playerName: name }
            : s
        ),
        updatedAt: Date.now(),
      });
    },
    [isMockMode, room]
  );

  const handleRollAll = useCallback(() => {
    if (anySpinning || !room) return;
    if (!isMockMode) {
      invokeHub("RollAll", code);
      return;
    }

    const occupied = room.slots.filter((s) => s.isOccupied);
    if (occupied.length === 0) return;
    if (availableChampions.length < occupied.length) {
      showTempWarning(
        `Precisa de pelo menos ${occupied.length} campeões disponíveis nos filtros.`
      );
      return;
    }

    const picked = shuffleArray(availableChampions).slice(0, occupied.length);
    const winners: Record<string, Champion> = {};
    occupied.forEach((slot, idx) => {
      winners[slot.slotId] = picked[idx];
    });

    const triggerSurprise: SurpriseEventId | null =
      Math.random() < MOCK_SURPRISE_CHANCE
        ? pickRandomSurpriseEvent(lastSurpriseEventRef.current)
        : null;
    if (triggerSurprise) {
      lastSurpriseEventRef.current = triggerSurprise;
    }

    const lockRerolls =
      triggerSurprise === "musical-chairs" || triggerSurprise === "dictator";
    const mockDictatorSlotId =
      triggerSurprise === "dictator" ? (mySlotId ?? occupied[0]?.slotId ?? null) : null;

    applyRoomUpdate({
      ...room,
      focusedSlotId: null,
      activeSurpriseEvent: triggerSurprise,
      dictatorSlotId: mockDictatorSlotId,
      slots: room.slots.map((s) =>
        winners[s.slotId]
          ? {
              ...s,
              currentChampion: winners[s.slotId],
              history: [],
              rerollsLeft: lockRerolls ? 0 : DEFAULT_REROLLS,
            }
          : s
      ),
      lastSpinEvent: {
        eventId: `mock-${Date.now()}`,
        triggeredBy: "local",
        type: "all",
        slotId: null,
        winners,
        surpriseEvent: triggerSurprise,
      },
      updatedAt: Date.now(),
    });
  }, [
    anySpinning,
    applyRoomUpdate,
    availableChampions,
    code,
    invokeHub,
    isMockMode,
    room,
    showTempWarning,
  ]);

  const runMockSingleRoll = useCallback(
    (slotId: string, isReroll: boolean) => {
      if (!room) return;
      const targetSlot = room.slots.find((s) => s.slotId === slotId);
      if (!targetSlot || !targetSlot.isOccupied) return;
      if (isReroll && targetSlot.rerollsLeft <= 0) return;

      const takenIds = new Set<string>();
      for (const s of room.slots) {
        if (s.slotId === slotId) continue;
        if (s.currentChampion) takenIds.add(s.currentChampion.id);
      }
      const selfAvoid = new Set<string>();
      if (targetSlot.currentChampion) selfAvoid.add(targetSlot.currentChampion.id);
      targetSlot.history.forEach((c) => selfAvoid.add(c.id));

      let candidates = availableChampions.filter(
        (c) => !takenIds.has(c.id) && !selfAvoid.has(c.id)
      );
      if (candidates.length === 0) {
        candidates = availableChampions.filter((c) => !takenIds.has(c.id));
      }
      if (candidates.length === 0) {
        showTempWarning("Nenhum campeão disponível nos filtros atuais.");
        return;
      }

      const winner = candidates[Math.floor(Math.random() * candidates.length)];
      applyRoomUpdate({
        ...room,
        focusedSlotId: isReroll ? room.focusedSlotId : slotId,
        slots: room.slots.map((s) =>
          s.slotId === slotId
            ? {
                ...s,
                currentChampion: winner,
                history:
                  isReroll && s.currentChampion
                    ? [...s.history, s.currentChampion]
                    : s.history,
                rerollsLeft:
                  isReroll && s.currentChampion
                    ? Math.max(0, s.rerollsLeft - 1)
                    : s.rerollsLeft,
              }
            : s
        ),
        lastSpinEvent: {
          eventId: `mock-${Date.now()}`,
          triggeredBy: "local",
          type: "solo",
          slotId,
          winners: { [slotId]: winner },
        },
        updatedAt: Date.now(),
      });
    },
    [applyRoomUpdate, availableChampions, room, showTempWarning]
  );

  const handleRollSolo = useCallback(
    (slotId: string) => {
      if (spinning[slotId]) return;
      if (isMockMode) {
        runMockSingleRoll(slotId, false);
        return;
      }
      invokeHub("RollSolo", code, slotId, false);
    },
    [code, invokeHub, isMockMode, runMockSingleRoll, spinning]
  );

  const handleReroll = useCallback(
    (slotId: string) => {
      if (spinning[slotId]) return;
      if (isMockMode) {
        runMockSingleRoll(slotId, true);
        return;
      }
      invokeHub("RollSolo", code, slotId, true);
    },
    [code, invokeHub, isMockMode, runMockSingleRoll, spinning]
  );

  const handleSpinComplete = useCallback((slotId: string, winner: Champion) => {
    setRevealedChamps((prev) => ({ ...prev, [slotId]: winner }));
    setSpinning((prev) => {
      const next = { ...prev, [slotId]: false };
      const stillSpinning = Object.values(next).some(Boolean);
      if (!stillSpinning && pendingSurpriseRef.current) {
        const triggered = pendingSurpriseRef.current;
        pendingSurpriseRef.current = null;
        if (surpriseTimerRef.current) clearTimeout(surpriseTimerRef.current);
        surpriseTimerRef.current = setTimeout(() => {
          const currentRoom = roomRef.current;
          const occupied = currentRoom
            ? currentRoom.slots.filter(
                (s) => s.isOccupied && s.currentChampion
              )
            : [];

          if (triggered === "musical-chairs") {
            setChairChampions(
              occupied
                .map((s) => s.currentChampion)
                .filter((c): c is Champion => Boolean(c))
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
  }, []);

  const mySlotId = useMemo(() => {
    if (!room) return null;
    if (myNameRef.current) {
      const matched = room.slots.find(
        (s) => s.isOccupied && s.playerName === myNameRef.current
      );
      if (matched) return matched.slotId;
    }
    return room.slots.find((s) => s.isOccupied)?.slotId ?? null;
  }, [room]);

  const handleClaimChair = useCallback(
    (championId: string) => {
      const currentRoom = roomRef.current;
      if (!currentRoom) return;

      if (!isMockMode) {
        invokeHub("ClaimChairChampion", code, championId, mySlotId);
        return;
      }

      const mySlot =
        currentRoom.slots.find((s) => s.slotId === mySlotId) ??
        currentRoom.slots.find((s) => s.isOccupied);
      if (!mySlot || !mySlot.playerName) return;

      const myTheme = getSlotTheme(mySlot.index);

      setChairClaims((prev) => {
        if (prev[championId]) return prev;
        if (Object.values(prev).some((v) => v.slotId === mySlot.slotId)) {
          return prev;
        }

        soundEngine.playLockIn(mySlot.index);
        const updated: ChairClaimMap = {
          ...prev,
          [championId]: {
            slotId: mySlot.slotId,
            playerName: mySlot.playerName!,
            accentHex: myTheme.accentHex,
          },
        };

        // In mock preview mode, simulate the other occupied players grabbing the remaining orbiting champions
        const otherSlots = currentRoom.slots.filter(
          (s) => s.isOccupied && s.slotId !== mySlot.slotId && s.playerName
        );
        const unclaimedChamps = shuffleArray(
          chairChampions.filter((c) => !updated[c.id])
        );

        otherSlots.forEach((botSlot, idx) => {
          const botChamp = unclaimedChamps[idx];
          if (!botChamp) return;
          setTimeout(() => {
            const botTheme = getSlotTheme(botSlot.index);
            soundEngine.playLockIn(botSlot.index);
            setChairClaims((curr) => {
              if (curr[botChamp.id]) return curr;
              const nextClaims: ChairClaimMap = {
                ...curr,
                [botChamp.id]: {
                  slotId: botSlot.slotId,
                  playerName: botSlot.playerName!,
                  accentHex: botTheme.accentHex,
                },
              };

              // Once every champion has been claimed, apply the new owners to the room cards (with 0 rerolls!)
              if (chairChampions.every((c) => Boolean(nextClaims[c.id]))) {
                const slotToChamp: Record<string, Champion> = {};
                for (const c of chairChampions) {
                  const owner = nextClaims[c.id];
                  if (owner) slotToChamp[owner.slotId] = c;
                }
                setRevealedChamps((rPrev) => ({ ...rPrev, ...slotToChamp }));
                setRoom((r) =>
                  r
                    ? {
                        ...r,
                        slots: r.slots.map((s) =>
                          slotToChamp[s.slotId]
                            ? {
                                ...s,
                                currentChampion: slotToChamp[s.slotId],
                                rerollsLeft: 0,
                              }
                            : s
                        ),
                      }
                    : r
                );
              }
              return nextClaims;
            });
          }, 850 + idx * 800);
        });

        return updated;
      });
    },
    [chairChampions, code, invokeHub, isMockMode, mySlotId]
  );

  const handleAssignDictator = useCallback(
    (championId: string, targetSlotId: string) => {
      const currentRoom = roomRef.current;
      if (!currentRoom) return;

      if (!isMockMode) {
        invokeHub(
          "AssignDictatorChampion",
          code,
          championId,
          targetSlotId,
          mySlotId
        );
        return;
      }

      const targetSlot = currentRoom.slots.find(
        (s) => s.slotId === targetSlotId && s.isOccupied
      );
      if (!targetSlot || !targetSlot.playerName) return;

      soundEngine.playLockIn(targetSlot.index);
      setChairClaims((prev) => {
        if (prev[championId]) return prev;
        if (Object.values(prev).some((v) => v.slotId === targetSlot.slotId)) {
          return prev;
        }
        const nextClaims: ChairClaimMap = {
          ...prev,
          [championId]: {
            slotId: targetSlot.slotId,
            playerName: targetSlot.playerName!,
            accentHex: getSlotTheme(targetSlot.index).accentHex,
          },
        };

        // Auto-assign last remaining champion to the dictator
        const activeSlots = currentRoom.slots.filter((s) => s.isOccupied);
        const unclaimedChamps = chairChampions.filter((c) => !nextClaims[c.id]);
        const unclaimedSlots = activeSlots.filter(
          (s) => !Object.values(nextClaims).some((c) => c.slotId === s.slotId)
        );
        if (unclaimedChamps.length === 1 && unclaimedSlots.length === 1) {
          const lastChamp = unclaimedChamps[0];
          const lastSlot = unclaimedSlots[0];
          nextClaims[lastChamp.id] = {
            slotId: lastSlot.slotId,
            playerName: lastSlot.playerName ?? `Jogador ${lastSlot.index + 1}`,
            accentHex: getSlotTheme(lastSlot.index).accentHex,
          };
        }

        if (chairChampions.every((c) => Boolean(nextClaims[c.id]))) {
          const slotToChamp: Record<string, Champion> = {};
          for (const c of chairChampions) {
            const owner = nextClaims[c.id];
            if (owner) slotToChamp[owner.slotId] = c;
          }
          setRevealedChamps((rPrev) => ({ ...rPrev, ...slotToChamp }));
          setRoom((r) =>
            r
              ? {
                  ...r,
                  slots: r.slots.map((s) =>
                    slotToChamp[s.slotId]
                      ? {
                          ...s,
                          currentChampion: slotToChamp[s.slotId],
                          rerollsLeft: 0,
                        }
                      : s
                  ),
                }
              : r
          );
        }

        return nextClaims;
      });
    },
    [chairChampions, code, invokeHub, isMockMode, mySlotId]
  );

  // Builds deterministicas (iguais pra todos na sala e reativas mesmo se /api/items carregar depois)
  const lockedBuilds = useMemo(() => {
    if (
      !room ||
      activeSurpriseEvent !== "forced-build" ||
      itemsCatalog.length === 0
    ) {
      return {} as Record<string, GeneratedArenaBuild>;
    }
    const result: Record<string, GeneratedArenaBuild> = {};
    for (const slot of room.slots) {
      const champ = revealedChamps[slot.slotId] ?? slot.currentChampion;
      if (slot.isOccupied && champ) {
        result[slot.slotId] = generateCoherentArenaBuild(
          champ,
          itemsCatalog,
          "coherent",
          `${buildSeed}:${slot.slotId}:${champ.id}`
        );
      }
    }
    return result;
  }, [activeSurpriseEvent, buildSeed, itemsCatalog, revealedChamps, room]);

  const surprisePlayerBuilds: SurprisePlayerBuildEntry[] = useMemo(() => {
    if (!room) return [];
    return room.slots
      .filter((s) => s.isOccupied && s.playerName && revealedChamps[s.slotId])
      .map((s) => ({
        slotId: s.slotId,
        playerName: s.playerName!,
        accentHex: getSlotTheme(s.index).accentHex,
        champion: revealedChamps[s.slotId]!,
        build: lockedBuilds[s.slotId] ?? null,
      }));
  }, [lockedBuilds, revealedChamps, room]);

  const handleToggleChallenge = useCallback(() => {
    if (anySpinning || !room) return;
    if (isMockMode) {
      const nextId = room.activeChallengeId
        ? null
        : pickRandomChallenge().id;
      setRoom({ ...room, activeChallengeId: nextId });
      return;
    }
    if (room.activeChallengeId) {
      invokeHub("SetChallenge", code, null);
    } else {
      invokeHub("ShuffleChallenge", code);
    }
  }, [anySpinning, code, invokeHub, isMockMode, room]);

  const handleShuffleChallenge = useCallback(() => {
    if (anySpinning || !room) return;
    if (isMockMode) {
      const next = pickRandomChallenge(room.activeChallengeId);
      setRoom({ ...room, activeChallengeId: next.id });
      return;
    }
    invokeHub("ShuffleChallenge", code);
  }, [anySpinning, code, invokeHub, isMockMode, room]);

  const handleClearTable = useCallback(() => {
    if (anySpinning || !room) return;
    if (isMockMode) {
      setRoom({
        ...room,
        focusedSlotId: null,
        activeSurpriseEvent: null,
        lastSpinEvent: null,
        slots: room.slots.map((s) => ({
          ...s,
          currentChampion: null,
          history: [],
          rerollsLeft: DEFAULT_REROLLS,
        })),
      });
      setRevealedChamps({});
      setShowSurpriseModal(false);
      setShowSurpriseBanner(false);
      setActiveSurpriseEvent(null);
      setChairChampions([]);
      setChairClaims({});
      lastChairClaimCountRef.current = 0;
      return;
    }
    invokeHub("ClearTable", code);
  }, [anySpinning, code, invokeHub, isMockMode, room]);

  const handleResetFocus = useCallback(() => {
    if (isMockMode && room) {
      setRoom({ ...room, focusedSlotId: null });
      return;
    }
    invokeHub("SetFocusedSlot", code, null);
  }, [code, invokeHub, isMockMode, room]);

  const updateFilters = useCallback(
    (excludedClasses: ChampionClass[], excludedChampionIds: string[]) => {
      if (isMockMode && room) {
        setRoom({
          ...room,
          filters: { excludedClasses, excludedChampionIds },
        });
        return;
      }
      invokeHub("UpdateFilters", code, {
        excludedClasses,
        excludedChampionIds,
      });
    },
    [code, invokeHub, isMockMode, room]
  );

  const handleToggleClass = useCallback(
    (cls: ChampionClass) => {
      const current = room?.filters.excludedClasses ?? [];
      const next = current.includes(cls)
        ? current.filter((c) => c !== cls)
        : [...current, cls];
      updateFilters(next, room?.filters.excludedChampionIds ?? []);
    },
    [room?.filters, updateFilters]
  );

  const handleToggleChampion = useCallback(
    (champId: string) => {
      const current = room?.filters.excludedChampionIds ?? [];
      const next = current.includes(champId)
        ? current.filter((id) => id !== champId)
        : [...current, champId];
      updateFilters(room?.filters.excludedClasses ?? [], next);
    },
    [room?.filters, updateFilters]
  );

  const handleClearFilters = useCallback(() => {
    updateFilters([], []);
  }, [updateFilters]);

  const handleToggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      return next;
    });
  }, []);

  const handleConfirmNickname = useCallback(
    async (newName: string) => {
      const cleaned = newName.trim();
      if (!cleaned) return;
      myNameRef.current = cleaned;
      setMyNickname(cleaned);
      setNeedsNickname(false);
      writeSessionJson(NICKNAME_STORAGE_KEY, cleaned);

      if (isMockMode) {
        setRoom((prev) =>
          prev
            ? {
                ...prev,
                slots: prev.slots.map((s) =>
                  s.slotId === mySlotId || s.index === 0
                    ? { ...s, isOccupied: true, playerName: cleaned }
                    : s
                ),
              }
            : prev
        );
        return;
      }

      const conn = connectionRef.current;
      if (conn && conn.state === signalR.HubConnectionState.Connected) {
        try {
          const updated = await conn.invoke<SessionRoomDto>(
            "JoinSession",
            code,
            cleaned,
            null
          );
          applyRoomUpdate(updated);
        } catch {
          // Ignora falha silenciosa
        }
      }
    },
    [applyRoomUpdate, code, isMockMode, mySlotId]
  );

  const handleCopyInvite = useCallback(() => {
    navigator.clipboard.writeText(code).then(() => {
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2200);
    });
  }, [code]);

  return {
    code,
    isMockMode,
    room,
    status,
    errorMsg,
    warningMsg,
    champions,
    activeChallenge,
    availableChampions,
    drawerOpen,
    setDrawerOpen,
    soundOn,
    copiedInvite,
    splashPreview,
    setSplashPreview,
    spinJobs,
    spinning,
    anySpinning,
    revealedChamps,
    activeSurpriseEvent,
    dictatorSlotId,
    showSurpriseModal,
    setShowSurpriseModal,
    showSurpriseBanner,
    lockedBuilds,
    surprisePlayerBuilds,
    chairChampions,
    chairClaims,
    mySlotId,
    myNickname,
    needsNickname,
    setNeedsNickname,
    handleConfirmNickname,
    handleClaimChair,
    handleAssignDictator,
    dismissSurpriseEvent: () => {
      setShowSurpriseModal(false);
      setShowSurpriseBanner(false);
    },
    handleSimulatePlayerJoin,
    handleRollAll,
    handleRollSolo,
    handleReroll,
    handleSpinComplete,
    handleToggleChallenge,
    handleShuffleChallenge,
    handleClearTable,
    handleResetFocus,
    handleToggleClass,
    handleToggleChampion,
    handleClearFilters,
    updateFilters,
    handleToggleSound,
    handleCopyInvite,
  };
}
