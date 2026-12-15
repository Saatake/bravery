"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Award,
  Ban,
  CheckCircle2,
  Dices,
  Flame,
  Loader2,
  Lock,
  LogOut,
  RotateCcw,
  ShieldAlert,
  Shuffle,
  Skull,
  SlidersHorizontal,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  Champion,
  ChampionClass,
  CLASS_LABEL_MAP,
  getChallengeById,
  pickRandomChallenge,
} from "@/lib/champions";
import { soundEngine } from "@/lib/sound";
import {
  LiveRoomState,
  LiveSpinEvent,
  MatchOutcome,
  MatchRecord,
  PlayerId,
} from "@/lib/store";
import { LoginGate } from "./LoginGate";
import {
  PlayerConfig,
  PlayerRouletteCard,
  SpinJob,
} from "./PlayerRouletteCard";
import { FilterDrawer } from "./FilterDrawer";
import { MatchHistorySection } from "./MatchHistorySection";

const PLAYERS: PlayerConfig[] = [
  {
    id: "kim",
    name: "Kim",
    accentHex: "#0AC8B9",
    accentGlow: "rgba(10, 200, 185, 0.28)",
    badgeBg: "rgba(10, 200, 185, 0.14)",
    borderActive: "#0AC8B9",
    textAccent: "text-[#0AC8B9]",
  },
  {
    id: "edinho",
    name: "Edinho",
    accentHex: "#C8AA6E",
    accentGlow: "rgba(200, 170, 110, 0.30)",
    badgeBg: "rgba(200, 170, 110, 0.16)",
    borderActive: "#C8AA6E",
    textAccent: "text-[#C8AA6E]",
  },
  {
    id: "joao",
    name: "João Pedro",
    accentHex: "#F43F5E",
    accentGlow: "rgba(244, 63, 94, 0.28)",
    badgeBg: "rgba(244, 63, 94, 0.14)",
    borderActive: "#F43F5E",
    textAccent: "text-[#F43F5E]",
  },
];

const FILTERS_STORAGE_KEY = "lol-arena-filters-v1";
const MATCHES_STORAGE_KEY = "lol-arena-matches-v1";
const DEFAULT_REROLLS = 2;

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildRouletteStrip(
  pool: Champion[],
  winner: Champion,
  stripLength = 32,
  targetIndex = 28
): Champion[] {
  const strip: Champion[] = [];
  const fillerPool = pool.length > 1 ? pool : [winner];

  for (let i = 0; i < stripLength; i++) {
    if (i === targetIndex) {
      strip.push(winner);
    } else {
      let pick = fillerPool[Math.floor(Math.random() * fillerPool.length)];
      if (
        fillerPool.length > 1 &&
        (i === targetIndex - 1 || i === targetIndex + 1) &&
        pick.id === winner.id
      ) {
        pick = fillerPool.find((c) => c.id !== winner.id) || pick;
      }
      strip.push(pick);
    }
  }
  return strip;
}

export function ArenaApp() {
  const [authStatus, setAuthStatus] = useState<
    "checking" | "unauthenticated" | "authenticated"
  >("checking");

  const [champions, setChampions] = useState<Champion[]>([]);
  const [loadingChamps, setLoadingChamps] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Storage mode ("cloud" when Upstash Redis is connected on Vercel, else "local")
  const [storageMode, setStorageMode] = useState<"cloud" | "local">("local");

  // Filters (synced with cloud if available, always cached in localStorage)
  const [excludedClasses, setExcludedClasses] = useState<ChampionClass[]>([]);
  const [excludedChampionIds, setExcludedChampionIds] = useState<string[]>([]);
  const [filtersHydrated, setFiltersHydrated] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Match History & Scoreboard
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [matchNote, setMatchNote] = useState("");
  const [savingMatch, setSavingMatch] = useState(false);
  const [savedComboKey, setSavedComboKey] = useState<string | null>(null);

  // Sound toggle
  const [soundOn, setSoundOn] = useState(true);

  // Per-player state
  const [currentChamps, setCurrentChamps] = useState<
    Record<PlayerId, Champion | null>
  >({
    kim: null,
    edinho: null,
    joao: null,
  });

  const [history, setHistory] = useState<Record<PlayerId, Champion[]>>({
    kim: [],
    edinho: [],
    joao: [],
  });

  const [rerolls, setRerolls] = useState<Record<PlayerId, number>>({
    kim: DEFAULT_REROLLS,
    edinho: DEFAULT_REROLLS,
    joao: DEFAULT_REROLLS,
  });

  const [spinJobs, setSpinJobs] = useState<Record<PlayerId, SpinJob | null>>({
    kim: null,
    edinho: null,
    joao: null,
  });

  const [spinning, setSpinning] = useState<Record<PlayerId, boolean>>({
    kim: false,
    edinho: false,
    joao: false,
  });

  // Solo focus mode: when rolling only one player, spotlight just that player
  const [focusedPlayerId, setFocusedPlayerId] = useState<PlayerId | null>(null);

  // Random Challenge mode (cannot be manually picked; locks out non-matching champs in filters)
  const [activeChallengeId, setActiveChallengeId] = useState<string | null>(
    null
  );

  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [splashPreview, setSplashPreview] = useState<{
    player: PlayerConfig;
    champion: Champion;
  } | null>(null);

  const jobCounterRef = useRef(1);
  const clientIdRef = useRef("client");
  const lastSeenUpdatedAtRef = useRef(0);
  const lastSeenSpinEventIdRef = useRef<string | null>(null);
  const lastSeenMatchesAtRef = useRef(0);
  const lastSeenFiltersAtRef = useRef(0);
  const skipNextFilterSyncRef = useRef(false);

  useEffect(() => {
    clientIdRef.current = `c-${Math.random().toString(36).slice(2, 9)}-${Date.now().toString(36)}`;
  }, []);

  const pushRoomState = useCallback(
    async (partial: Partial<LiveRoomState>) => {
      if (storageMode !== "cloud") return;
      try {
        const res = await fetch("/api/state", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...partial,
            senderId: clientIdRef.current,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            state?: LiveRoomState;
          };
          if (data.state?.updatedAt) {
            lastSeenUpdatedAtRef.current = Math.max(
              lastSeenUpdatedAtRef.current,
              data.state.updatedAt
            );
          }
        }
      } catch {
        // Ignore transient sync errors
      }
    },
    [storageMode]
  );

  // Helper to read localStorage safely
  const readLocalMatches = useCallback((): MatchRecord[] => {
    try {
      const raw = localStorage.getItem(MATCHES_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as MatchRecord[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, []);

  const readLocalFilters = useCallback(() => {
    try {
      const raw = localStorage.getItem(FILTERS_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as {
        excludedClasses?: ChampionClass[];
        excludedChampionIds?: string[];
      };
    } catch {
      return null;
    }
  }, []);

  // Load initial data after login
  const loadAppData = useCallback(async () => {
    setLoadingChamps(true);
    setLoadError(null);

    try {
      const [champsRes, matchesRes, filtersRes, stateRes] = await Promise.all([
        fetch("/api/champions"),
        fetch("/api/matches"),
        fetch("/api/filters"),
        fetch("/api/state"),
      ]);

      if (champsRes.status === 401) {
        setAuthStatus("unauthenticated");
        return;
      }

      if (!champsRes.ok) {
        throw new Error("Erro ao carregar campeões");
      }

      const champsData = (await champsRes.json()) as {
        version: string;
        champions: Champion[];
      };
      setChampions(champsData.champions);

      // Hydrate matches (cloud or local)
      if (matchesRes.ok) {
        const mData = (await matchesRes.json()) as {
          mode: "cloud" | "local";
          matches: MatchRecord[];
        };
        setStorageMode(mData.mode);
        if (mData.mode === "cloud") {
          setMatches(mData.matches);
        } else {
          setMatches(readLocalMatches());
        }
      } else {
        setMatches(readLocalMatches());
      }

      // Hydrate filters (cloud or local)
      if (filtersRes.ok) {
        const fData = (await filtersRes.json()) as {
          mode: "cloud" | "local";
          filters: {
            excludedClasses: ChampionClass[];
            excludedChampionIds: string[];
          } | null;
        };
        if (fData.mode === "cloud" && fData.filters) {
          skipNextFilterSyncRef.current = true;
          setExcludedClasses(fData.filters.excludedClasses || []);
          setExcludedChampionIds(fData.filters.excludedChampionIds || []);
        } else {
          const localF = readLocalFilters();
          if (localF?.excludedClasses) setExcludedClasses(localF.excludedClasses);
          if (localF?.excludedChampionIds)
            setExcludedChampionIds(localF.excludedChampionIds);
        }
      } else {
        const localF = readLocalFilters();
        if (localF?.excludedClasses) setExcludedClasses(localF.excludedClasses);
        if (localF?.excludedChampionIds)
          setExcludedChampionIds(localF.excludedChampionIds);
      }

      // Hydrate live room state (current trio on board)
      if (stateRes.ok) {
        const sData = (await stateRes.json()) as {
          mode: "cloud" | "local";
          state: LiveRoomState | null;
        };
        if (
          sData.mode === "cloud" &&
          sData.state &&
          typeof sData.state === "object"
        ) {
          lastSeenUpdatedAtRef.current = sData.state.updatedAt || 0;
          lastSeenSpinEventIdRef.current =
            sData.state.lastSpinEvent?.eventId || null;
          lastSeenMatchesAtRef.current = sData.state.matchesUpdatedAt || 0;
          lastSeenFiltersAtRef.current = sData.state.filtersUpdatedAt || 0;
          if (sData.state.currentChamps) {
            setCurrentChamps({
              kim: sData.state.currentChamps.kim ?? null,
              edinho: sData.state.currentChamps.edinho ?? null,
              joao: sData.state.currentChamps.joao ?? null,
            });
          }
          if (sData.state.history) {
            setHistory({
              kim: Array.isArray(sData.state.history.kim)
                ? sData.state.history.kim
                : [],
              edinho: Array.isArray(sData.state.history.edinho)
                ? sData.state.history.edinho
                : [],
              joao: Array.isArray(sData.state.history.joao)
                ? sData.state.history.joao
                : [],
            });
          }
          if (sData.state.rerolls) {
            setRerolls({
              kim:
                typeof sData.state.rerolls.kim === "number"
                  ? sData.state.rerolls.kim
                  : DEFAULT_REROLLS,
              edinho:
                typeof sData.state.rerolls.edinho === "number"
                  ? sData.state.rerolls.edinho
                  : DEFAULT_REROLLS,
              joao:
                typeof sData.state.rerolls.joao === "number"
                  ? sData.state.rerolls.joao
                  : DEFAULT_REROLLS,
            });
          }
          setFocusedPlayerId(sData.state.focusedPlayerId ?? null);
          setActiveChallengeId(sData.state.activeChallengeId ?? null);
        }
      }

      setFiltersHydrated(true);
    } catch {
      setLoadError(
        "Não foi possível carregar os campeões da Riot. Tente recarregar."
      );
    } finally {
      setLoadingChamps(false);
    }
  }, [readLocalFilters, readLocalMatches]);

  // Persist filters to localStorage + cloud (when enabled)
  useEffect(() => {
    if (!filtersHydrated || authStatus !== "authenticated") return;
    try {
      localStorage.setItem(
        FILTERS_STORAGE_KEY,
        JSON.stringify({ excludedClasses, excludedChampionIds })
      );
    } catch {
      // Ignore storage errors
    }

    if (storageMode === "cloud") {
      if (skipNextFilterSyncRef.current) {
        skipNextFilterSyncRef.current = false;
        return;
      }
      fetch("/api/filters", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ excludedClasses, excludedChampionIds }),
      })
        .then(() => {
          const now = Date.now();
          lastSeenFiltersAtRef.current = now;
          pushRoomState({ filtersUpdatedAt: now });
        })
        .catch(() => {});
    }
  }, [
    excludedClasses,
    excludedChampionIds,
    filtersHydrated,
    authStatus,
    storageMode,
    pushRoomState,
  ]);

  // Initial session check
  useEffect(() => {
    let active = true;
    fetch("/api/auth/session")
      .then((res) => res.json())
      .then((data: { authenticated?: boolean }) => {
        if (!active) return;
        if (data.authenticated) {
          setAuthStatus("authenticated");
          loadAppData();
        } else {
          setAuthStatus("unauthenticated");
        }
      })
      .catch(() => {
        if (active) setAuthStatus("unauthenticated");
      });
    return () => {
      active = false;
    };
  }, [loadAppData]);

  const activeChallenge = useMemo(
    () => getChallengeById(activeChallengeId),
    [activeChallengeId]
  );

  // Available champion pool after Challenge lock + class + specific champion bans
  const availableChampions = useMemo(() => {
    const classSet = new Set(excludedClasses);
    const champSet = new Set(excludedChampionIds);

    // If a random Challenge is active, strictly lock to champions allowed by the challenge
    if (activeChallenge) {
      const challengePool = champions.filter((c) => activeChallenge.allows(c));
      const withUserBans = challengePool.filter((c) => {
        if (champSet.has(c.id)) return false;
        if (c.tags.some((t) => classSet.has(t))) return false;
        return true;
      });
      // If user's personal class bans conflict with the challenge (e.g. Support banned during "Caos dos Suportes"),
      // keep only individual bans so the challenge always remains playable.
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

  const showTempWarning = useCallback((msg: string) => {
    setWarningMsg(msg);
    setTimeout(() => {
      setWarningMsg((curr) => (curr === msg ? null : curr));
    }, 4500);
  }, []);

  // Roll ALL 3 players in dramatic staggered sequence!
  const handleRollAll = useCallback(() => {
    if (anySpinning) return;
    if (availableChampions.length < 3) {
      showTempWarning(
        "Precisa de pelo menos 3 campeões disponíveis nos filtros para sortear os 3!"
      );
      return;
    }

    soundEngine.playRollStart();

    const picked = shuffleArray(availableChampions).slice(0, 3);
    const durations = [2500, 3350, 4200];

    const newJobs: Record<PlayerId, SpinJob> = {
      kim: {
        id: jobCounterRef.current++,
        strip: buildRouletteStrip(availableChampions, picked[0], 30, 26),
        targetIndex: 26,
        winner: picked[0],
        durationMs: durations[0],
      },
      edinho: {
        id: jobCounterRef.current++,
        strip: buildRouletteStrip(availableChampions, picked[1], 36, 32),
        targetIndex: 32,
        winner: picked[1],
        durationMs: durations[1],
      },
      joao: {
        id: jobCounterRef.current++,
        strip: buildRouletteStrip(availableChampions, picked[2], 42, 38),
        targetIndex: 38,
        winner: picked[2],
        durationMs: durations[2],
      },
    };

    const nextHistory: Record<PlayerId, Champion[]> = {
      kim: [],
      edinho: [],
      joao: [],
    };
    const nextRerolls: Record<PlayerId, number> = {
      kim: DEFAULT_REROLLS,
      edinho: DEFAULT_REROLLS,
      joao: DEFAULT_REROLLS,
    };
    const eventId = `${clientIdRef.current}-${Date.now()}`;
    lastSeenSpinEventIdRef.current = eventId;

    setFocusedPlayerId(null);
    setSavedComboKey(null);
    setMatchNote("");
    setHistory(nextHistory);
    setRerolls(nextRerolls);
    setSpinJobs(newJobs);
    setSpinning({ kim: true, edinho: true, joao: true });

    const spinEvent: LiveSpinEvent = {
      eventId,
      senderId: clientIdRef.current,
      type: "all",
      winners: {
        kim: picked[0],
        edinho: picked[1],
        joao: picked[2],
      },
    };

    pushRoomState({
      currentChamps: {
        kim: picked[0],
        edinho: picked[1],
        joao: picked[2],
      },
      history: nextHistory,
      rerolls: nextRerolls,
      focusedPlayerId: null,
      lastSpinEvent: spinEvent,
    });
  }, [anySpinning, availableChampions, pushRoomState, showTempWarning]);

  // Roll ONLY ONE player (Kim, Edinho, or João Pedro)
  const triggerSingleRoll = useCallback(
    (playerId: PlayerId, isReroll: boolean) => {
      if (spinning[playerId]) return;

      const takenIds = new Set<string>();
      for (const p of PLAYERS) {
        if (p.id === playerId) continue;
        const held = currentChamps[p.id];
        if (held) takenIds.add(held.id);
        const activeJob = spinJobs[p.id];
        if (spinning[p.id] && activeJob) takenIds.add(activeJob.winner.id);
      }

      const selfAvoid = new Set<string>();
      const selfCurrent = currentChamps[playerId];
      if (selfCurrent) selfAvoid.add(selfCurrent.id);
      history[playerId].forEach((c) => selfAvoid.add(c.id));

      let candidates = availableChampions.filter(
        (c) => !takenIds.has(c.id) && !selfAvoid.has(c.id)
      );

      if (candidates.length === 0) {
        candidates = availableChampions.filter((c) => !takenIds.has(c.id));
      }

      if (candidates.length === 0) {
        showTempWarning(
          "Não sobrou nenhum campeão disponível nos filtros! Desbane alguns campeões ou classes."
        );
        return;
      }

      soundEngine.playRollStart();

      const winner = candidates[Math.floor(Math.random() * candidates.length)];
      const job: SpinJob = {
        id: jobCounterRef.current++,
        strip: buildRouletteStrip(availableChampions, winner, 32, 28),
        targetIndex: 28,
        winner,
        durationMs: 2800,
      };

      setSavedComboKey(null);

      const nextHistory: Record<PlayerId, Champion[]> =
        isReroll && selfCurrent
          ? { ...history, [playerId]: [...history[playerId], selfCurrent] }
          : history;
      const nextRerolls: Record<PlayerId, number> =
        isReroll && selfCurrent
          ? { ...rerolls, [playerId]: Math.max(0, rerolls[playerId] - 1) }
          : rerolls;
      const nextFocus = isReroll ? focusedPlayerId : playerId;
      const eventId = `${clientIdRef.current}-${Date.now()}`;
      lastSeenSpinEventIdRef.current = eventId;

      if (isReroll && selfCurrent) {
        setHistory(nextHistory);
        setRerolls(nextRerolls);
      }

      setSpinJobs((prev) => ({ ...prev, [playerId]: job }));
      setSpinning((prev) => ({ ...prev, [playerId]: true }));

      const spinEvent: LiveSpinEvent = {
        eventId,
        senderId: clientIdRef.current,
        type: "solo",
        playerId,
        winners: { [playerId]: winner },
      };

      pushRoomState({
        currentChamps: { ...currentChamps, [playerId]: winner },
        history: nextHistory,
        rerolls: nextRerolls,
        focusedPlayerId: nextFocus,
        lastSpinEvent: spinEvent,
      });
    },
    [
      availableChampions,
      currentChamps,
      focusedPlayerId,
      history,
      pushRoomState,
      rerolls,
      showTempWarning,
      spinJobs,
      spinning,
    ]
  );

  const handleRollSolo = useCallback(
    (playerId: PlayerId) => {
      setFocusedPlayerId(playerId);
      triggerSingleRoll(playerId, false);
    },
    [triggerSingleRoll]
  );

  const handleReroll = useCallback(
    (playerId: PlayerId) => {
      if (rerolls[playerId] <= 0) return;
      triggerSingleRoll(playerId, true);
    },
    [rerolls, triggerSingleRoll]
  );

  const handleSpinComplete = useCallback(
    (playerId: PlayerId, winner: Champion) => {
      setCurrentChamps((prev) => ({ ...prev, [playerId]: winner }));
      setSpinning((prev) => ({ ...prev, [playerId]: false }));
    },
    []
  );

  // Record the current 3-champion match into Scoreboard + History
  const handleRecordMatch = useCallback(
    async (outcome: MatchOutcome) => {
      if (
        !currentChamps.kim ||
        !currentChamps.edinho ||
        !currentChamps.joao ||
        savingMatch
      ) {
        return;
      }

      setSavingMatch(true);
      const record: MatchRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
        outcome,
        note: matchNote.trim() || undefined,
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
      };

      try {
        const res = await fetch("/api/matches", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(record),
        });

        if (res.ok) {
          const data = (await res.json()) as {
            mode: "cloud" | "local";
            matches?: MatchRecord[];
          };
          if (data.mode === "cloud" && Array.isArray(data.matches)) {
            setMatches(data.matches);
            const now = Date.now();
            lastSeenMatchesAtRef.current = now;
            pushRoomState({ matchesUpdatedAt: now });
          } else {
            setMatches((prev) => {
              const updated = [record, ...prev].slice(0, 150);
              try {
                localStorage.setItem(
                  MATCHES_STORAGE_KEY,
                  JSON.stringify(updated)
                );
              } catch {}
              return updated;
            });
          }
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
      currentChamps,
      currentComboKey,
      matchNote,
      pushRoomState,
      savingMatch,
      showTempWarning,
    ]
  );

  const handleDeleteMatch = useCallback(
    async (id: string) => {
      setMatches((prev) => {
        const updated = prev.filter((m) => m.id !== id);
        try {
          localStorage.setItem(MATCHES_STORAGE_KEY, JSON.stringify(updated));
        } catch {}
        return updated;
      });

      try {
        const res = await fetch(`/api/matches?id=${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        if (res.ok) {
          const data = (await res.json()) as {
            mode: "cloud" | "local";
            matches?: MatchRecord[];
          };
          if (data.mode === "cloud" && Array.isArray(data.matches)) {
            setMatches(data.matches);
            const now = Date.now();
            lastSeenMatchesAtRef.current = now;
            pushRoomState({ matchesUpdatedAt: now });
          }
        }
      } catch {}
    },
    [pushRoomState]
  );

  const handleClearAllMatches = useCallback(async () => {
    setMatches([]);
    try {
      localStorage.removeItem(MATCHES_STORAGE_KEY);
    } catch {}

    try {
      const res = await fetch("/api/matches?clear=1", { method: "DELETE" });
      if (res.ok && storageMode === "cloud") {
        const now = Date.now();
        lastSeenMatchesAtRef.current = now;
        pushRoomState({ matchesUpdatedAt: now });
      }
    } catch {}
  }, [pushRoomState, storageMode]);

  const handleNewMatch = useCallback(() => {
    if (anySpinning) return;
    const emptyChamps: Record<PlayerId, Champion | null> = {
      kim: null,
      edinho: null,
      joao: null,
    };
    const emptyHistory: Record<PlayerId, Champion[]> = {
      kim: [],
      edinho: [],
      joao: [],
    };
    const resetRerolls: Record<PlayerId, number> = {
      kim: DEFAULT_REROLLS,
      edinho: DEFAULT_REROLLS,
      joao: DEFAULT_REROLLS,
    };
    setFocusedPlayerId(null);
    setCurrentChamps(emptyChamps);
    setHistory(emptyHistory);
    setRerolls(resetRerolls);
    setSavedComboKey(null);
    setMatchNote("");
    pushRoomState({
      currentChamps: emptyChamps,
      history: emptyHistory,
      rerolls: resetRerolls,
      focusedPlayerId: null,
      lastSpinEvent: null,
    });
  }, [anySpinning, pushRoomState]);

  // Real-time room polling so Kim, Edinho & João Pedro see rolls simultaneously!
  useEffect(() => {
    if (authStatus !== "authenticated" || storageMode !== "cloud") return;
    if (champions.length === 0) return;

    let cancelled = false;

    const poll = async () => {
      if (cancelled || document.hidden) return;
      try {
        const res = await fetch("/api/state", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as {
          mode: "cloud" | "local";
          state: LiveRoomState | null;
        };
        const remote = data.state;
        if (!remote || typeof remote !== "object" || cancelled) return;

        // Refresh scoreboard/history if another friend updated matches
        if (
          remote.matchesUpdatedAt &&
          remote.matchesUpdatedAt > lastSeenMatchesAtRef.current
        ) {
          lastSeenMatchesAtRef.current = remote.matchesUpdatedAt;
          fetch("/api/matches", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .then((mData: { matches?: MatchRecord[] } | null) => {
              if (!cancelled && Array.isArray(mData?.matches)) {
                setMatches(mData.matches);
              }
            })
            .catch(() => {});
        }

        // Refresh banlist if another friend changed filters
        if (
          remote.filtersUpdatedAt &&
          remote.filtersUpdatedAt > lastSeenFiltersAtRef.current
        ) {
          lastSeenFiltersAtRef.current = remote.filtersUpdatedAt;
          fetch("/api/filters", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .then(
              (
                fData: {
                  filters?: {
                    excludedClasses: ChampionClass[];
                    excludedChampionIds: string[];
                  } | null;
                } | null
              ) => {
                if (!cancelled && fData?.filters) {
                  skipNextFilterSyncRef.current = true;
                  setExcludedClasses(fData.filters.excludedClasses || []);
                  setExcludedChampionIds(
                    fData.filters.excludedChampionIds || []
                  );
                }
              }
            )
            .catch(() => {});
        }

        // Ignore board updates we sent ourselves
        if (
          remote.updatedAt <= lastSeenUpdatedAtRef.current ||
          remote.senderId === clientIdRef.current
        ) {
          return;
        }
        lastSeenUpdatedAtRef.current = remote.updatedAt;
        if (remote.activeChallengeId !== undefined) {
          setActiveChallengeId(remote.activeChallengeId ?? null);
        }

        const spinEvt = remote.lastSpinEvent;
        if (
          spinEvt &&
          spinEvt.eventId !== lastSeenSpinEventIdRef.current &&
          spinEvt.senderId !== clientIdRef.current
        ) {
          lastSeenSpinEventIdRef.current = spinEvt.eventId;
          const pool =
            availableChampions.length > 0 ? availableChampions : champions;

          setHistory(remote.history);
          setRerolls(remote.rerolls);
          setFocusedPlayerId(remote.focusedPlayerId ?? null);
          setSavedComboKey(null);
          soundEngine.playRollStart();

          if (
            spinEvt.type === "all" &&
            spinEvt.winners.kim &&
            spinEvt.winners.edinho &&
            spinEvt.winners.joao
          ) {
            setSpinJobs({
              kim: {
                id: jobCounterRef.current++,
                strip: buildRouletteStrip(pool, spinEvt.winners.kim, 30, 26),
                targetIndex: 26,
                winner: spinEvt.winners.kim,
                durationMs: 2500,
              },
              edinho: {
                id: jobCounterRef.current++,
                strip: buildRouletteStrip(pool, spinEvt.winners.edinho, 36, 32),
                targetIndex: 32,
                winner: spinEvt.winners.edinho,
                durationMs: 3350,
              },
              joao: {
                id: jobCounterRef.current++,
                strip: buildRouletteStrip(pool, spinEvt.winners.joao, 42, 38),
                targetIndex: 38,
                winner: spinEvt.winners.joao,
                durationMs: 4200,
              },
            });
            setSpinning({ kim: true, edinho: true, joao: true });
          } else if (
            spinEvt.type === "solo" &&
            spinEvt.playerId &&
            spinEvt.winners[spinEvt.playerId]
          ) {
            const pid = spinEvt.playerId;
            const w = spinEvt.winners[pid]!;
            // Sync the other 2 players' champs immediately, animate only pid
            setCurrentChamps((prev) => ({
              ...remote.currentChamps,
              [pid]: prev[pid],
            }));
            setSpinJobs((prev) => ({
              ...prev,
              [pid]: {
                id: jobCounterRef.current++,
                strip: buildRouletteStrip(pool, w, 32, 28),
                targetIndex: 28,
                winner: w,
                durationMs: 2800,
              },
            }));
            setSpinning((prev) => ({ ...prev, [pid]: true }));
          } else {
            setCurrentChamps(remote.currentChamps);
          }
        } else {
          // Non-spin update (e.g. cleared table)
          if (remote.currentChamps) {
            setCurrentChamps({
              kim: remote.currentChamps.kim ?? null,
              edinho: remote.currentChamps.edinho ?? null,
              joao: remote.currentChamps.joao ?? null,
            });
          }
          if (remote.history) {
            setHistory({
              kim: Array.isArray(remote.history.kim) ? remote.history.kim : [],
              edinho: Array.isArray(remote.history.edinho)
                ? remote.history.edinho
                : [],
              joao: Array.isArray(remote.history.joao)
                ? remote.history.joao
                : [],
            });
          }
          if (remote.rerolls) {
            setRerolls({
              kim:
                typeof remote.rerolls.kim === "number"
                  ? remote.rerolls.kim
                  : DEFAULT_REROLLS,
              edinho:
                typeof remote.rerolls.edinho === "number"
                  ? remote.rerolls.edinho
                  : DEFAULT_REROLLS,
              joao:
                typeof remote.rerolls.joao === "number"
                  ? remote.rerolls.joao
                  : DEFAULT_REROLLS,
            });
          }
          setFocusedPlayerId(remote.focusedPlayerId ?? null);
        }
      } catch {
        // Ignore transient network errors
      }
    };

    const interval = setInterval(poll, 1200);
    const onVisible = () => {
      if (!document.hidden) poll();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);

    return () => {
      cancelled = true;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [authStatus, availableChampions, champions, storageMode]);

  const handleToggleChallengeMode = useCallback(() => {
    if (anySpinning) return;
    if (activeChallengeId) {
      setActiveChallengeId(null);
      pushRoomState({ activeChallengeId: null });
    } else {
      const picked = pickRandomChallenge();
      setActiveChallengeId(picked.id);
      pushRoomState({ activeChallengeId: picked.id });
    }
  }, [activeChallengeId, anySpinning, pushRoomState]);

  const handleShuffleChallenge = useCallback(() => {
    if (anySpinning) return;
    const picked = pickRandomChallenge(activeChallengeId);
    setActiveChallengeId(picked.id);
    pushRoomState({ activeChallengeId: picked.id });
  }, [activeChallengeId, anySpinning, pushRoomState]);

  const handleToggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      return next;
    });
  }, []);

  const handleLogout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthStatus("unauthenticated");
    setChampions([]);
  }, []);

  const handleToggleClass = useCallback((cls: ChampionClass) => {
    setExcludedClasses((prev) =>
      prev.includes(cls) ? prev.filter((c) => c !== cls) : [...prev, cls]
    );
  }, []);

  const handleToggleChampion = useCallback((champId: string) => {
    setExcludedChampionIds((prev) =>
      prev.includes(champId)
        ? prev.filter((id) => id !== champId)
        : [...prev, champId]
    );
  }, []);

  const handleClearFilters = useCallback(() => {
    setExcludedClasses([]);
    setExcludedChampionIds([]);
  }, []);

  const handleImportFilters = useCallback(
    (classes: ChampionClass[], champIds: string[]) => {
      setExcludedClasses(classes);
      setExcludedChampionIds(champIds);
    },
    []
  );

  // Loading auth state
  if (authStatus === "checking") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-[#C8AA6E]">
          <Loader2 className="w-8 h-8 animate-spin" />
          <p className="font-[family-name:var(--font-cinzel)] text-sm tracking-widest uppercase">
            Carregando Arena...
          </p>
        </div>
      </div>
    );
  }

  // Password gate
  if (authStatus === "unauthenticated") {
    return (
      <LoginGate
        onSuccess={() => {
          setAuthStatus("authenticated");
          loadAppData();
        }}
      />
    );
  }

  const totalExcludedFilters =
    excludedClasses.length + excludedChampionIds.length;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Clean Minimal Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#060911]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setFocusedPlayerId(null)}
              className="font-[family-name:var(--font-cinzel)] text-base sm:text-lg font-bold tracking-[0.2em] text-[#E8D2A0] hover:text-[#FFFDF7] transition cursor-pointer"
            >
              ARENA
            </button>
            {storageMode === "cloud" && (
              <span
                title="Sala sincronizada em tempo real entre vocês 3"
                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-400/90"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Ao vivo</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleToggleChallengeMode}
              disabled={anySpinning}
              title={
                activeChallenge
                  ? "Desativar modo Desafios e destravar filtros"
                  : "Ativar modo Desafios (sorteia uma regra aleatória que trava os filtros)"
              }
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer disabled:opacity-40 ${
                activeChallenge
                  ? "border-amber-500/60 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 shadow-[0_0_16px_rgba(245,158,11,0.2)]"
                  : "border-white/10 bg-white/[0.04] text-[#D8D2C5] hover:border-amber-500/40 hover:text-amber-200"
              }`}
            >
              <Flame
                className={`w-3.5 h-3.5 ${
                  activeChallenge ? "text-amber-400" : "text-[#8E897E]"
                }`}
              />
              <span>Desafios</span>
              {activeChallenge && (
                <span className="text-[10px] font-bold uppercase text-amber-300">
                  ON
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer ${
                activeChallenge
                  ? "border-amber-500/45 bg-amber-500/10 text-amber-100 hover:bg-amber-500/20"
                  : totalExcludedFilters > 0
                    ? "border-rose-500/45 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20"
                    : "border-white/10 bg-white/[0.04] text-[#D8D2C5] hover:border-white/25 hover:text-white"
              }`}
            >
              {activeChallenge ? (
                <Lock className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#C8AA6E]" />
              )}
              <span>Filtros</span>
              <span className="text-[11px] text-[#8E897E]">
                {availableChampions.length}
              </span>
            </button>

            <button
              type="button"
              onClick={handleToggleSound}
              title={soundOn ? "Silenciar efeitos sonoros" : "Ativar som"}
              className="p-2 rounded-lg text-[#9C978A] hover:text-[#F0E6D2] hover:bg-white/5 transition cursor-pointer"
            >
              {soundOn ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4 opacity-50" />
              )}
            </button>

            <button
              type="button"
              onClick={handleNewMatch}
              disabled={anySpinning}
              title="Limpar mesa e resetar rerolls"
              className="p-2 rounded-lg text-[#9C978A] hover:text-[#F0E6D2] hover:bg-white/5 disabled:opacity-35 transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Sair"
              className="p-2 rounded-lg text-[#7E7A70] hover:text-rose-300 hover:bg-white/5 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
        {/* Loading / Error State */}
        {loadingChamps && (
          <div className="flex items-center justify-center py-20 gap-3 text-[#C8AA6E]">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span className="text-sm font-medium">
              Buscando campeões atualizados da Riot...
            </span>
          </div>
        )}

        {loadError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-center text-sm text-rose-200">
            {loadError}
          </div>
        )}

        {!loadingChamps && !loadError && (
          <>
            {/* Dramatic Command Bar: Roll All 3 OR Roll Individually */}
            <section className="flex flex-col lg:flex-row items-center justify-between gap-4 rounded-2xl border border-[#C8AA6E]/25 bg-[#0A101D]/80 backdrop-blur-md p-4 sm:p-5 shadow-[0_10px_40px_rgba(0,0,0,0.45)]">
              {/* Main Big CTA: SORTEAR OS 3 */}
              <button
                type="button"
                onClick={handleRollAll}
                disabled={anySpinning || availableChampions.length < 3}
                className="group relative w-full lg:w-auto overflow-hidden flex items-center justify-center gap-3 px-8 py-4 rounded-xl bg-gradient-to-r from-[#8A672C] via-[#D4B678] to-[#8A672C] text-[#090D16] font-[family-name:var(--font-cinzel)] text-base sm:text-lg font-extrabold uppercase tracking-[0.18em] shadow-[0_0_35px_rgba(200,170,110,0.35)] hover:brightness-110 active:scale-[0.985] disabled:opacity-45 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <span className="pointer-events-none absolute inset-y-0 w-24 bg-white/35 blur-md animate-shimmer" />
                <Dices
                  className={`w-6 h-6 ${anySpinning ? "animate-spin" : ""}`}
                />
                <span>{anySpinning ? "Sorteando..." : "Sortear os 3"}</span>
              </button>

              {/* Individual Quick-Roll Buttons */}
              <div className="flex flex-wrap items-center justify-center gap-2 w-full lg:w-auto">
                <span className="text-[11px] uppercase tracking-[0.16em] text-[#8E897E] mr-1 hidden sm:inline">
                  Ou individual:
                </span>
                {PLAYERS.map((player) => {
                  const isFocused = focusedPlayerId === player.id;
                  return (
                    <button
                      key={player.id}
                      type="button"
                      onClick={() => handleRollSolo(player.id)}
                      disabled={
                        spinning[player.id] || availableChampions.length === 0
                      }
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold uppercase tracking-wider text-[#F0E6D2] hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                      style={{
                        borderColor: isFocused
                          ? player.accentHex
                          : `${player.accentHex}55`,
                        backgroundColor: isFocused
                          ? player.badgeBg
                          : "rgba(6, 10, 20, 0.9)",
                        boxShadow: isFocused
                          ? `0 0 18px ${player.accentGlow}`
                          : undefined,
                      }}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{
                          backgroundColor: player.accentHex,
                          boxShadow: `0 0 8px ${player.accentHex}`,
                        }}
                      />
                      <span>Só o {player.name}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Active Random Challenge Lock Banner */}
            {activeChallenge && (
              <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-500/45 bg-gradient-to-r from-amber-950/35 via-[#141009] to-amber-950/25 px-4 sm:px-5 py-3.5 shadow-[0_0_30px_rgba(245,158,11,0.12)]">
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/40 shrink-0">
                    <Lock className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-400">
                        Desafio Aleatório Ativo
                      </span>
                      <span className="text-[11px] text-amber-200/70">
                        · {availableChampions.length} campeões liberados
                      </span>
                    </div>
                    <p className="font-[family-name:var(--font-cinzel)] text-base sm:text-lg font-bold text-[#FFF5DD] leading-snug">
                      {activeChallenge.title}
                    </p>
                    <p className="text-xs text-amber-100/75">
                      {activeChallenge.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleShuffleChallenge}
                    disabled={anySpinning}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-500/45 bg-amber-500/15 text-xs font-bold text-amber-200 hover:bg-amber-500/25 disabled:opacity-40 transition cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>Outro aleatório</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleChallengeMode}
                    disabled={anySpinning}
                    title="Desativar modo Desafios"
                    className="p-2 rounded-xl border border-white/10 bg-white/5 text-[#9C978A] hover:text-white hover:border-white/25 disabled:opacity-40 transition cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </section>
            )}

            {/* Warning Banner */}
            {warningMsg && (
              <div className="flex items-center justify-center gap-2 rounded-xl border border-amber-500/45 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-200">
                <ShieldAlert className="w-4 h-4 shrink-0 text-amber-400" />
                <span>{warningMsg}</span>
              </div>
            )}

            {/* Arena Stage: Solo Spotlight Mode OR 3-Column Trio View */}
            {focusedPlayerId ? (
              (() => {
                const focusedIdx = PLAYERS.findIndex(
                  (p) => p.id === focusedPlayerId
                );
                const focusedPlayer = PLAYERS[focusedIdx];
                return (
                  <section className="relative flex flex-col items-center gap-4 py-2">
                    {/* Ambient Spotlight behind focused player */}
                    <div
                      className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] h-[480px] rounded-full blur-[110px] opacity-25"
                      style={{ backgroundColor: focusedPlayer.accentHex }}
                    />

                    <div className="relative z-10 w-full max-w-[440px] flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setFocusedPlayerId(null)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 bg-[#0A101D]/90 text-xs font-semibold text-[#D6D0C4] hover:text-white hover:border-[#C8AA6E]/50 transition cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Voltar para os 3</span>
                      </button>

                      <span className="text-[11px] uppercase tracking-[0.18em] text-[#8E897E]">
                        Modo Foco ·{" "}
                        <strong style={{ color: focusedPlayer.accentHex }}>
                          {focusedPlayer.name}
                        </strong>
                      </span>
                    </div>

                    <div className="relative z-10 w-full max-w-[440px]">
                      <PlayerRouletteCard
                        key={focusedPlayer.id}
                        player={focusedPlayer}
                        playerIndex={focusedIdx}
                        champion={currentChamps[focusedPlayer.id]}
                        history={history[focusedPlayer.id]}
                        rerollsLeft={rerolls[focusedPlayer.id]}
                        spinJob={spinJobs[focusedPlayer.id]}
                        isSpinning={spinning[focusedPlayer.id]}
                        canRoll={availableChampions.length > 0}
                        onSpinComplete={handleSpinComplete}
                        onRollSolo={handleRollSolo}
                        onReroll={handleReroll}
                        onPreviewSplash={(p, c) =>
                          setSplashPreview({ player: p, champion: c })
                        }
                      />
                    </div>
                  </section>
                );
              })()
            ) : (
              <section className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
                {PLAYERS.map((player, idx) => (
                  <PlayerRouletteCard
                    key={player.id}
                    player={player}
                    playerIndex={idx}
                    champion={currentChamps[player.id]}
                    history={history[player.id]}
                    rerollsLeft={rerolls[player.id]}
                    spinJob={spinJobs[player.id]}
                    isSpinning={spinning[player.id]}
                    canRoll={availableChampions.length > 0}
                    onSpinComplete={handleSpinComplete}
                    onRollSolo={handleRollSolo}
                    onReroll={handleReroll}
                    onPreviewSplash={(p, c) =>
                      setSplashPreview({ player: p, champion: c })
                    }
                  />
                ))}
              </section>
            )}

            {/* Quick Match Result Recorder Bar (appears once all 3 champs are locked in) */}
            {allThreePicked && !anySpinning && (
              <section className="rounded-2xl border border-[#C8AA6E]/35 bg-gradient-to-r from-[#0C1322] via-[#10182A] to-[#0C1322] p-4 sm:p-5 shadow-[0_10px_35px_rgba(0,0,0,0.4)]">
                {alreadyRecordedThisCombo ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-emerald-300 text-sm font-semibold">
                      <CheckCircle2 className="w-5 h-5" />
                      <span>
                        Partida registrada no placar! Bora pro próximo sorteio?
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleRollAll}
                      className="px-4 py-2 rounded-xl bg-[#C8AA6E]/20 border border-[#C8AA6E]/55 text-xs font-bold uppercase tracking-wider text-[#F9E7BE] hover:bg-[#C8AA6E]/30 transition cursor-pointer"
                    >
                      Sortear próximo trio
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#C8AA6E]">
                        Registrar Resultado no Placar
                      </p>
                      <p className="text-xs text-[#9C978A] mt-0.5">
                        Como foi o trio{" "}
                        <strong className="text-[#0AC8B9]">
                          {currentChamps.kim?.name}
                        </strong>
                        ,{" "}
                        <strong className="text-[#C8AA6E]">
                          {currentChamps.edinho?.name}
                        </strong>{" "}
                        &{" "}
                        <strong className="text-[#F43F5E]">
                          {currentChamps.joao?.name}
                        </strong>
                        ?
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                      <input
                        type="text"
                        value={matchNote}
                        onChange={(e) => setMatchNote(e.target.value)}
                        maxLength={60}
                        placeholder="Obs. opcional (ex: Azir carregou)"
                        className="rounded-xl border border-white/15 bg-[#060A14] px-3.5 py-2 text-xs text-[#F0E6D2] placeholder-[#6B675E] focus:outline-none focus:border-[#C8AA6E] sm:w-56"
                      />

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={savingMatch}
                          onClick={() => handleRecordMatch("first")}
                          className="flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-[#C8AA6E]/70 bg-[#C8AA6E]/20 text-xs font-bold uppercase tracking-wider text-[#F9E7BE] hover:bg-[#C8AA6E]/30 disabled:opacity-50 transition cursor-pointer"
                        >
                          <Trophy className="w-3.5 h-3.5 text-[#E6C886]" />
                          <span>1º</span>
                        </button>

                        <button
                          type="button"
                          disabled={savingMatch}
                          onClick={() => handleRecordMatch("second")}
                          className="flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-slate-300/50 bg-slate-300/15 text-xs font-bold uppercase tracking-wider text-slate-200 hover:bg-slate-300/25 disabled:opacity-50 transition cursor-pointer"
                        >
                          <Award className="w-3.5 h-3.5 text-slate-300" />
                          <span>2º</span>
                        </button>

                        <button
                          type="button"
                          disabled={savingMatch}
                          onClick={() => handleRecordMatch("third")}
                          className="flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-amber-600/60 bg-amber-600/15 text-xs font-bold uppercase tracking-wider text-amber-200 hover:bg-amber-600/25 disabled:opacity-50 transition cursor-pointer"
                        >
                          <Award className="w-3.5 h-3.5 text-amber-400" />
                          <span>3º</span>
                        </button>

                        <button
                          type="button"
                          disabled={savingMatch}
                          onClick={() => handleRecordMatch("fourth")}
                          className="flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-[#0AC8B9]/60 bg-[#0AC8B9]/15 text-xs font-bold uppercase tracking-wider text-[#7CF3E8] hover:bg-[#0AC8B9]/25 disabled:opacity-50 transition cursor-pointer"
                        >
                          <Award className="w-3.5 h-3.5 text-[#0AC8B9]" />
                          <span>4º</span>
                        </button>

                        <button
                          type="button"
                          disabled={savingMatch}
                          onClick={() => handleRecordMatch("loss")}
                          className="flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-rose-500/55 bg-rose-500/15 text-xs font-bold uppercase tracking-wider text-rose-200 hover:bg-rose-500/25 disabled:opacity-50 transition cursor-pointer"
                        >
                          <Skull className="w-3.5 h-3.5 text-rose-400" />
                          <span>Derrota</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Active Banlist Pill Summary Bar */}
            {totalExcludedFilters > 0 && (
              <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/25 bg-rose-950/15 px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center gap-2 text-[#D8D2C5]">
                  <Ban className="w-4 h-4 text-rose-400 shrink-0" />
                  <span className="font-semibold text-rose-200">
                    Fora do sorteio:
                  </span>
                  {excludedClasses.map((cls) => (
                    <span
                      key={cls}
                      className="px-2 py-0.5 rounded-md bg-rose-500/20 border border-rose-500/35 text-rose-200"
                    >
                      Classe: {CLASS_LABEL_MAP[cls]}
                    </span>
                  ))}
                  {excludedChampionIds.length > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-white/8 border border-white/15 text-[#E8DFCE]">
                      {excludedChampionIds.length}{" "}
                      {excludedChampionIds.length === 1
                        ? "campeão banido"
                        : "campeões banidos"}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="text-[#C8AA6E] hover:underline font-semibold cursor-pointer"
                >
                  Editar lista
                </button>
              </section>
            )}

            {/* Scoreboard & Match History Section */}
            <MatchHistorySection
              matches={matches}
              storageMode={storageMode}
              onDeleteMatch={handleDeleteMatch}
              onClearAll={handleClearAllMatches}
            />
          </>
        )}
      </main>

      {/* Filter & Banlist Slide-Over Drawer */}
      <FilterDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        champions={champions}
        excludedClasses={excludedClasses}
        excludedChampionIds={excludedChampionIds}
        activeChallenge={activeChallenge}
        availableCount={availableChampions.length}
        onToggleClass={handleToggleClass}
        onToggleChampion={handleToggleChampion}
        onClearAll={handleClearFilters}
        onImportList={handleImportFilters}
      />

      {/* Full-Screen Splash Art Lightbox */}
      {splashPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
          onClick={() => setSplashPreview(null)}
        >
          <div
            className="relative max-w-4xl w-full rounded-2xl overflow-hidden border border-[#C8AA6E]/50 bg-[#070B14] shadow-[0_0_80px_rgba(200,170,110,0.25)]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSplashPreview(null)}
              className="absolute top-3 right-3 z-20 p-2 rounded-full bg-black/70 text-white hover:bg-black transition cursor-pointer"
              aria-label="Fechar prévia"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative aspect-video w-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={splashPreview.champion.splash}
                alt={splashPreview.champion.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#060911] via-transparent to-black/30" />
              <div className="absolute bottom-0 inset-x-0 p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <span
                    className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-[0.2em] mb-2 bg-black/70 border"
                    style={{
                      color: splashPreview.player.accentHex,
                      borderColor: `${splashPreview.player.accentHex}88`,
                    }}
                  >
                    Campeão de {splashPreview.player.name}
                  </span>
                  <h2 className="font-[family-name:var(--font-cinzel)] text-3xl sm:text-5xl font-extrabold uppercase text-transparent bg-clip-text bg-gradient-to-b from-[#FFFDF7] to-[#C8AA6E]">
                    {splashPreview.champion.name}
                  </h2>
                  <p className="text-sm sm:text-base italic text-[#D6D0C4] capitalize">
                    {splashPreview.champion.title}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {splashPreview.champion.tags.map((t) => (
                    <span
                      key={t}
                      className="px-2.5 py-1 rounded-lg bg-black/70 border border-[#C8AA6E]/40 text-xs font-semibold uppercase tracking-wider text-[#F0E6D2]"
                    >
                      {CLASS_LABEL_MAP[t]}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
