"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getChallengeById, pickRandomChallenge } from "@/entities/challenge";
import { Champion, ChampionClass } from "@/entities/champion";
import { MatchOutcome, MatchRecord } from "@/entities/match";
import {
  createPlayerMap,
  DEFAULT_REROLLS,
  PlayerConfig,
  PlayerId,
  PLAYERS,
} from "@/entities/player";
import { LiveRoomState, LiveSpinEvent, StorageMode } from "@/entities/room";
import { buildRouletteStrip, SpinJob } from "@/features/roulette";
import { shuffleArray } from "@/shared/lib/array";
import { soundEngine } from "@/shared/lib/sound";
import {
  readLocalJson,
  removeLocalKey,
  writeLocalJson,
} from "@/shared/lib/storage";

const FILTERS_STORAGE_KEY = "lol-arena-filters-v1";
const MATCHES_STORAGE_KEY = "lol-arena-matches-v1";

type AuthStatus = "checking" | "unauthenticated" | "authenticated";

interface StoredFilters {
  excludedClasses?: ChampionClass[];
  excludedChampionIds?: string[];
}

export function useArenaRoom() {
  const [authStatus, setAuthStatus] = useState<AuthStatus>("checking");

  const [champions, setChampions] = useState<Champion[]>([]);
  const [loadingChamps, setLoadingChamps] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [storageMode, setStorageMode] = useState<StorageMode>("local");

  // Filters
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
          const data = (await res.json()) as { state?: LiveRoomState };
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

  const readLocalMatches = useCallback((): MatchRecord[] => {
    const parsed = readLocalJson<MatchRecord[]>(MATCHES_STORAGE_KEY);
    return Array.isArray(parsed) ? parsed : [];
  }, []);

  const readLocalFilters = useCallback((): StoredFilters | null => {
    return readLocalJson<StoredFilters>(FILTERS_STORAGE_KEY);
  }, []);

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
          mode: StorageMode;
          matches: MatchRecord[];
        };
        setStorageMode(mData.mode);
        setMatches(
          mData.mode === "cloud" ? mData.matches : readLocalMatches()
        );
      } else {
        setMatches(readLocalMatches());
      }

      // Hydrate filters (cloud or local)
      if (filtersRes.ok) {
        const fData = (await filtersRes.json()) as {
          mode: StorageMode;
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
          if (localF?.excludedClasses)
            setExcludedClasses(localF.excludedClasses);
          if (localF?.excludedChampionIds)
            setExcludedChampionIds(localF.excludedChampionIds);
        }
      } else {
        const localF = readLocalFilters();
        if (localF?.excludedClasses) setExcludedClasses(localF.excludedClasses);
        if (localF?.excludedChampionIds)
          setExcludedChampionIds(localF.excludedChampionIds);
      }

      // Hydrate live room state
      if (stateRes.ok) {
        const sData = (await stateRes.json()) as {
          mode: StorageMode;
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
    writeLocalJson(FILTERS_STORAGE_KEY, {
      excludedClasses,
      excludedChampionIds,
    });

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

    const nextHistory = createPlayerMap<Champion[]>(() => []);
    const nextRerolls = createPlayerMap(() => DEFAULT_REROLLS);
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
            mode: StorageMode;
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
              writeLocalJson(MATCHES_STORAGE_KEY, updated);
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
        writeLocalJson(MATCHES_STORAGE_KEY, updated);
        return updated;
      });

      try {
        const res = await fetch(`/api/matches?id=${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        if (res.ok) {
          const data = (await res.json()) as {
            mode: StorageMode;
            matches?: MatchRecord[];
          };
          if (data.mode === "cloud" && Array.isArray(data.matches)) {
            setMatches(data.matches);
            const now = Date.now();
            lastSeenMatchesAtRef.current = now;
            pushRoomState({ matchesUpdatedAt: now });
          }
        }
      } catch {
        // Ignore transient network errors
      }
    },
    [pushRoomState]
  );

  const handleClearAllMatches = useCallback(async () => {
    setMatches([]);
    removeLocalKey(MATCHES_STORAGE_KEY);

    try {
      const res = await fetch("/api/matches?clear=1", { method: "DELETE" });
      if (res.ok && storageMode === "cloud") {
        const now = Date.now();
        lastSeenMatchesAtRef.current = now;
        pushRoomState({ matchesUpdatedAt: now });
      }
    } catch {
      // Ignore transient network errors
    }
  }, [pushRoomState, storageMode]);

  const handleNewMatch = useCallback(() => {
    if (anySpinning) return;
    const emptyChamps = createPlayerMap<Champion | null>(() => null);
    const emptyHistory = createPlayerMap<Champion[]>(() => []);
    const resetRerolls = createPlayerMap(() => DEFAULT_REROLLS);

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

  // Real-time room polling for cloud mode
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
          mode: StorageMode;
          state: LiveRoomState | null;
        };
        const remote = data.state;
        if (!remote || typeof remote !== "object" || cancelled) return;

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

  const handleLoginSuccess = useCallback(() => {
    setAuthStatus("authenticated");
    loadAppData();
  }, [loadAppData]);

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
    setFocusedPlayerId,
    activeChallenge,
    availableChampions,
    warningMsg,
    splashPreview,
    setSplashPreview,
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
