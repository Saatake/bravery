"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as signalR from "@microsoft/signalr";
import { getChallengeById } from "@/entities/challenge";
import { Champion, ChampionClass } from "@/entities/champion";
import { SessionRoomDto } from "@/entities/session";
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
import { readLocalJson, writeLocalJson } from "@/shared/lib/storage";

const NICKNAME_STORAGE_KEY = "lol-arena-nickname-v1";

export function useSessionRoom(rawCode: string, initialNameFromQuery?: string) {
  const code = rawCode.trim().toUpperCase();

  const backendReady = isBackendConfigured();
  const [champions, setChampions] = useState<Champion[]>([]);
  const [room, setRoom] = useState<SessionRoomDto | null>(null);
  const [status, setStatus] = useState<
    "connecting" | "connected" | "not_found" | "error"
  >(backendReady ? "connecting" : "error");
  const [errorMsg, setErrorMsg] = useState<string | null>(
    backendReady
      ? null
      : "NEXT_PUBLIC_API_URL não está configurada. Aponte para o backend C# na Azure."
  );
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
  // Guarda os campeoes revelados apos o fim da animacao local da roleta
  const [revealedChamps, setRevealedChamps] = useState<
    Record<string, Champion | null>
  >({});

  const connectionRef = useRef<signalR.HubConnection | null>(null);
  const jobCounterRef = useRef(1);
  const lastSpinEventIdRef = useRef<string | null>(null);
  const championsRef = useRef<Champion[]>([]);

  const showTempWarning = useCallback((msg: string) => {
    setWarningMsg(msg);
    setTimeout(() => {
      setWarningMsg((curr) => (curr === msg ? null : curr));
    }, 4500);
  }, []);

  // Aplica atualizacoes vindas do SignalR e dispara animacao sincronizada quando houver novo SpinEvent
  const applyRoomUpdate = useCallback((next: SessionRoomDto) => {
    setRoom(next);

    const spinEvt = next.lastSpinEvent;
    if (spinEvt && spinEvt.eventId !== lastSpinEventIdRef.current) {
      lastSpinEventIdRef.current = spinEvt.eventId;
      const pool = championsRef.current;

      soundEngine.playRollStart();

      if (spinEvt.type === "all") {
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

    // Atualizacao sem novo giro (ex: jogador entrou/saiu ou mesa limpa)
    const syncedChamps: Record<string, Champion | null> = {};
    for (const slot of next.slots) {
      syncedChamps[slot.slotId] = slot.currentChampion;
    }
    setRevealedChamps(syncedChamps);
  }, []);

  useEffect(() => {
    if (!backendReady) {
      return;
    }

    let cancelled = false;
    const baseUrl = getBackendUrl();

    const storedName = readLocalJson<string>(NICKNAME_STORAGE_KEY);
    const chosenName =
      initialNameFromQuery?.trim() ||
      storedName?.trim() ||
      generateRandomNickname();
    writeLocalJson(NICKNAME_STORAGE_KEY, chosenName);

    async function connect() {
      try {
        // Carrega catalogo de campeoes e valida se a sala existe em paralelo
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

        // Evita disparar animacao antiga ao entrar numa sala que ja girou antes
        lastSpinEventIdRef.current = initialRoom.lastSpinEvent?.eventId ?? null;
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
  }, [applyRoomUpdate, backendReady, code, initialNameFromQuery]);

  const activeChallenge = useMemo(
    () => getChallengeById(room?.activeChallengeId),
    [room?.activeChallengeId]
  );

  const availableChampions = useMemo(() => {
    const excludedClasses = room?.filters.excludedClasses ?? [];
    const excludedChampionIds = room?.filters.excludedChampionIds ?? [];
    const classSet = new Set(excludedClasses);
    const champSet = new Set(excludedChampionIds);

    if (activeChallenge) {
      const challengePool = champions.filter((c) => activeChallenge.allows(c));
      const withUserBans = challengePool.filter((c) => {
        if (champSet.has(c.id)) return false;
        if (c.tags.some((t) => classSet.has(t))) return false;
        return true;
      });
      if (withUserBans.length < 3) {
        return challengePool.filter((c) => !champSet.has(c.id));
      }
      return withUserBans;
    }

    return champions.filter((c) => {
      if (champSet.has(c.id)) return false;
      if (c.tags.some((t) => classSet.has(t))) return false;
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

  const handleRollAll = useCallback(() => {
    if (anySpinning) return;
    invokeHub("RollAll", code);
  }, [anySpinning, code, invokeHub]);

  const handleRollSolo = useCallback(
    (slotId: string) => {
      if (spinning[slotId]) return;
      invokeHub("RollSolo", code, slotId, false);
    },
    [code, invokeHub, spinning]
  );

  const handleReroll = useCallback(
    (slotId: string) => {
      if (spinning[slotId]) return;
      invokeHub("RollSolo", code, slotId, true);
    },
    [code, invokeHub, spinning]
  );

  const handleSpinComplete = useCallback((slotId: string, winner: Champion) => {
    setRevealedChamps((prev) => ({ ...prev, [slotId]: winner }));
    setSpinning((prev) => ({ ...prev, [slotId]: false }));
  }, []);

  const handleToggleChallenge = useCallback(() => {
    if (anySpinning) return;
    if (room?.activeChallengeId) {
      invokeHub("SetChallenge", code, null);
    } else {
      invokeHub("ShuffleChallenge", code);
    }
  }, [anySpinning, code, invokeHub, room?.activeChallengeId]);

  const handleShuffleChallenge = useCallback(() => {
    if (anySpinning) return;
    invokeHub("ShuffleChallenge", code);
  }, [anySpinning, code, invokeHub]);

  const handleClearTable = useCallback(() => {
    if (anySpinning) return;
    invokeHub("ClearTable", code);
  }, [anySpinning, code, invokeHub]);

  const handleResetFocus = useCallback(() => {
    invokeHub("SetFocusedSlot", code, null);
  }, [code, invokeHub]);

  const updateFilters = useCallback(
    (excludedClasses: ChampionClass[], excludedChampionIds: string[]) => {
      invokeHub("UpdateFilters", code, {
        excludedClasses,
        excludedChampionIds,
      });
    },
    [code, invokeHub]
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

  const handleCopyInvite = useCallback(() => {
    const shareUrl = `${window.location.origin}/sala/${code}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2200);
    });
  }, [code]);

  return {
    code,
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
