"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Ban,
  Dices,
  Loader2,
  LogOut,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  Champion,
  ChampionClass,
  CLASS_LABEL_MAP,
} from "@/lib/champions";
import { soundEngine } from "@/lib/sound";
import { LoginGate } from "./LoginGate";
import {
  PlayerConfig,
  PlayerRouletteCard,
  SpinJob,
} from "./PlayerRouletteCard";
import { FilterDrawer } from "./FilterDrawer";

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

type PlayerId = PlayerConfig["id"];

const STORAGE_KEY = "lol-arena-filters-v1";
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
      // Avoid placing the exact winner right next to the target slot for extra suspense
      let pick = fillerPool[Math.floor(Math.random() * fillerPool.length)];
      if (
        fillerPool.length > 1 &&
        (i === targetIndex - 1 || i === targetIndex + 1) &&
        pick.id === winner.id
      ) {
        pick =
          fillerPool.find((c) => c.id !== winner.id) || pick;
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
  const [riotVersion, setRiotVersion] = useState<string>("");
  const [loadingChamps, setLoadingChamps] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filters (persisted in localStorage)
  const [excludedClasses, setExcludedClasses] = useState<ChampionClass[]>([]);
  const [excludedChampionIds, setExcludedChampionIds] = useState<string[]>([]);
  const [filtersHydrated, setFiltersHydrated] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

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

  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [splashPreview, setSplashPreview] = useState<{
    player: PlayerConfig;
    champion: Champion;
  } | null>(null);

  const jobCounterRef = useRef(1);

  // Load saved filters from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          excludedClasses?: ChampionClass[];
          excludedChampionIds?: string[];
        };
        if (Array.isArray(parsed.excludedClasses)) {
          setExcludedClasses(parsed.excludedClasses);
        }
        if (Array.isArray(parsed.excludedChampionIds)) {
          setExcludedChampionIds(parsed.excludedChampionIds);
        }
      }
    } catch {
      // Ignore storage errors
    } finally {
      setFiltersHydrated(true);
    }
  }, []);

  // Persist filters whenever they change
  useEffect(() => {
    if (!filtersHydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ excludedClasses, excludedChampionIds })
      );
    } catch {
      // Ignore storage errors
    }
  }, [excludedClasses, excludedChampionIds, filtersHydrated]);

  const fetchChampions = useCallback(async () => {
    setLoadingChamps(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/champions");
      if (res.status === 401) {
        setAuthStatus("unauthenticated");
        return;
      }
      if (!res.ok) {
        throw new Error("Erro ao carregar campeões");
      }
      const data = (await res.json()) as {
        version: string;
        champions: Champion[];
      };
      setRiotVersion(data.version);
      setChampions(data.champions);
    } catch {
      setLoadError(
        "Não foi possível carregar os campeões da Riot. Tente recarregar."
      );
    } finally {
      setLoadingChamps(false);
    }
  }, []);

  // Initial session check
  useEffect(() => {
    let active = true;
    fetch("/api/auth/session")
      .then((res) => res.json())
      .then((data: { authenticated?: boolean }) => {
        if (!active) return;
        if (data.authenticated) {
          setAuthStatus("authenticated");
          fetchChampions();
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
  }, [fetchChampions]);

  // Available champion pool after class + specific champion bans
  const availableChampions = useMemo(() => {
    const classSet = new Set(excludedClasses);
    const champSet = new Set(excludedChampionIds);
    return champions.filter((c) => {
      if (champSet.has(c.id)) return false;
      if (c.tags.some((t) => classSet.has(t))) return false;
      return true;
    });
  }, [champions, excludedClasses, excludedChampionIds]);

  const anySpinning = spinning.kim || spinning.edinho || spinning.joao;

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

    // Reset round history & restore rerolls for a fresh 3-player roll
    setHistory({ kim: [], edinho: [], joao: [] });
    setRerolls({
      kim: DEFAULT_REROLLS,
      edinho: DEFAULT_REROLLS,
      joao: DEFAULT_REROLLS,
    });
    setSpinJobs(newJobs);
    setSpinning({ kim: true, edinho: true, joao: true });
  }, [anySpinning, availableChampions, showTempWarning]);

  // Roll ONLY ONE player (Kim, Edinho, or João Pedro)
  const triggerSingleRoll = useCallback(
    (playerId: PlayerId, isReroll: boolean) => {
      if (spinning[playerId]) return;

      // Avoid champions currently held or being rolled by the other 2 players
      const takenIds = new Set<string>();
      for (const p of PLAYERS) {
        if (p.id === playerId) continue;
        const held = currentChamps[p.id];
        if (held) takenIds.add(held.id);
        const activeJob = spinJobs[p.id];
        if (spinning[p.id] && activeJob) takenIds.add(activeJob.winner.id);
      }

      // Also avoid this player's current champion & recent reroll history if possible
      const selfAvoid = new Set<string>();
      const selfCurrent = currentChamps[playerId];
      if (selfCurrent) selfAvoid.add(selfCurrent.id);
      history[playerId].forEach((c) => selfAvoid.add(c.id));

      let candidates = availableChampions.filter(
        (c) => !takenIds.has(c.id) && !selfAvoid.has(c.id)
      );

      // Fallback if pool is tiny: only avoid the other 2 players' champs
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

      if (isReroll && selfCurrent) {
        setHistory((prev) => ({
          ...prev,
          [playerId]: [...prev[playerId], selfCurrent],
        }));
        setRerolls((prev) => ({
          ...prev,
          [playerId]: Math.max(0, prev[playerId] - 1),
        }));
      }

      setSpinJobs((prev) => ({ ...prev, [playerId]: job }));
      setSpinning((prev) => ({ ...prev, [playerId]: true }));
    },
    [availableChampions, currentChamps, history, showTempWarning, spinJobs, spinning]
  );

  const handleRollSolo = useCallback(
    (playerId: PlayerId) => {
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

  const handleNewMatch = useCallback(() => {
    if (anySpinning) return;
    setCurrentChamps({ kim: null, edinho: null, joao: null });
    setHistory({ kim: [], edinho: [], joao: [] });
    setRerolls({
      kim: DEFAULT_REROLLS,
      edinho: DEFAULT_REROLLS,
      joao: DEFAULT_REROLLS,
    });
  }, [anySpinning]);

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
          fetchChampions();
        }}
      />
    );
  }

  const totalExcludedFilters =
    excludedClasses.length + excludedChampionIds.length;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Hextech Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#C8AA6E]/20 bg-[#060911]/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#C8AA6E]/25 to-[#0AC8B9]/15 border border-[#C8AA6E]/50 shadow-[0_0_20px_rgba(200,170,110,0.18)]">
              <Sparkles className="w-5 h-5 text-[#C8AA6E]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-[family-name:var(--font-cinzel)] text-lg sm:text-xl font-extrabold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-[#FFFDF7] via-[#E8D2A0] to-[#C8AA6E]">
                  ARENA SORTEADOR
                </h1>
                {riotVersion && (
                  <span className="hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#0AC8B9]/15 border border-[#0AC8B9]/35 text-[#0AC8B9]">
                    Patch {riotVersion}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#8E897E]">
                Trio: <span className="text-[#0AC8B9]">Kim</span> ·{" "}
                <span className="text-[#C8AA6E]">Edinho</span> ·{" "}
                <span className="text-[#F43F5E]">João Pedro</span>
              </p>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {/* Filters & Banlist Button */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                totalExcludedFilters > 0
                  ? "border-rose-500/50 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20"
                  : "border-[#C8AA6E]/30 bg-white/5 text-[#E8DFCE] hover:border-[#C8AA6E]/65 hover:bg-white/10"
              }`}
            >
              <SlidersHorizontal className="w-4 h-4 text-[#C8AA6E]" />
              <span>Filtros & Banlist</span>
              <span className="px-1.5 py-0.5 rounded-md bg-black/40 text-[11px] font-bold text-[#0AC8B9]">
                {availableChampions.length}
              </span>
            </button>

            {/* Sound Toggle */}
            <button
              type="button"
              onClick={handleToggleSound}
              title={soundOn ? "Silenciar efeitos sonoros" : "Ativar som"}
              className="p-2 rounded-xl border border-white/10 bg-white/5 text-[#C8C3B6] hover:text-[#F0E6D2] hover:border-[#C8AA6E]/45 transition cursor-pointer"
            >
              {soundOn ? (
                <Volume2 className="w-4 h-4 text-[#C8AA6E]" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#6B675E]" />
              )}
            </button>

            {/* Reset Match */}
            <button
              type="button"
              onClick={handleNewMatch}
              disabled={anySpinning}
              title="Limpar mesa e resetar rerolls"
              className="p-2 rounded-xl border border-white/10 bg-white/5 text-[#C8C3B6] hover:text-[#F0E6D2] hover:border-[#C8AA6E]/45 disabled:opacity-40 transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Logout */}
            <button
              type="button"
              onClick={handleLogout}
              title="Sair"
              className="p-2 rounded-xl border border-white/10 bg-white/5 text-[#8C887E] hover:text-rose-300 hover:border-rose-500/40 transition cursor-pointer"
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
                <span>
                  {anySpinning ? "Sorteando..." : "Sortear os 3"}
                </span>
              </button>

              {/* Individual Quick-Roll Buttons */}
              <div className="flex flex-wrap items-center justify-center gap-2 w-full lg:w-auto">
                <span className="text-[11px] uppercase tracking-[0.16em] text-[#8E897E] mr-1 hidden sm:inline">
                  Ou individual:
                </span>
                {PLAYERS.map((player) => (
                  <button
                    key={player.id}
                    type="button"
                    onClick={() => handleRollSolo(player.id)}
                    disabled={
                      spinning[player.id] || availableChampions.length === 0
                    }
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl border bg-[#060A14]/90 text-xs font-bold uppercase tracking-wider text-[#F0E6D2] hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                    style={{
                      borderColor: `${player.accentHex}66`,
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
                ))}
              </div>
            </section>

            {/* Warning Banner (if pool too small) */}
            {warningMsg && (
              <div className="flex items-center justify-center gap-2 rounded-xl border border-amber-500/45 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-200">
                <ShieldAlert className="w-4 h-4 shrink-0 text-amber-400" />
                <span>{warningMsg}</span>
              </div>
            )}

            {/* 3-Column Arena Stage: KIM, EDINHO & JOÃO PEDRO */}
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
