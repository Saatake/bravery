"use client";

import { useEffect, useRef, useState } from "react";
import {
  Dices,
  ExternalLink,
  Hammer,
  Maximize2,
  RefreshCw,
  Swords,
} from "lucide-react";
import {
  Champion,
  CLASS_LABEL_MAP,
  getOpggArenaUrl,
  resolveChampionImageUrl,
} from "@/entities/champion";
import { soundEngine } from "@/shared/lib/sound";
import { SpinJob } from "../model/types";

export interface RouletteSlotPlayer<TId extends string = string> {
  id: TId;
  name: string;
  accentHex: string;
  accentGlow: string;
  badgeBg: string;
  borderActive: string;
  textAccent: string;
}

interface PlayerRouletteCardProps<TId extends string = string> {
  player: RouletteSlotPlayer<TId>;
  playerIndex: number;
  champion: Champion | null;
  history: Champion[];
  rerollsLeft: number;
  spinJob: SpinJob | null;
  isSpinning: boolean;
  canRoll: boolean;
  onSpinComplete: (playerId: TId, winner: Champion) => void;
  onRollSolo: (playerId: TId) => void;
  onReroll: (playerId: TId) => void;
  onPreviewSplash: (
    player: RouletteSlotPlayer<TId>,
    champion: Champion
  ) => void;
  onOpenRandomBuild?: (
    player: RouletteSlotPlayer<TId>,
    champion: Champion
  ) => void;
}

const ITEM_HEIGHT = 112;

export function PlayerRouletteCard<TId extends string = string>({
  player,
  playerIndex,
  champion,
  history,
  rerollsLeft,
  spinJob,
  isSpinning,
  canRoll,
  onSpinComplete,
  onRollSolo,
  onReroll,
  onPreviewSplash,
  onOpenRandomBuild,
}: PlayerRouletteCardProps<TId>) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const [reticleLocked, setReticleLocked] = useState(false);
  const [revealFlashKey, setRevealFlashKey] = useState(0);
  const [justRevealed, setJustRevealed] = useState(false);

  const onSpinCompleteRef = useRef(onSpinComplete);
  useEffect(() => {
    onSpinCompleteRef.current = onSpinComplete;
  }, [onSpinComplete]);

  useEffect(() => {
    if (!spinJob || !isSpinning) return;

    let rafId = 0;
    let lockTimeout: ReturnType<typeof setTimeout> | null = null;
    let flashTimeout: ReturnType<typeof setTimeout> | null = null;

    const startTime = performance.now();
    const viewportHeight = viewportRef.current?.clientHeight || 440;
    const endY =
      spinJob.targetIndex * ITEM_HEIGHT + ITEM_HEIGHT / 2 - viewportHeight / 2;

    let lastTickIndex = -1;
    let initialized = false;

    const step = (now: number) => {
      if (!initialized) {
        initialized = true;
        setReticleLocked(false);
        setJustRevealed(false);
      }
      const elapsed = now - startTime;
      const t = Math.min(elapsed / spinJob.durationMs, 1);

      // Dramatic quartic-quintic ease-out: blazing fast start, nail-biting slow crawl at the end
      const eased = 1 - Math.pow(1 - t, 4.35);
      const currentY = endY * eased;

      if (stripRef.current) {
        stripRef.current.style.transform = `translate3d(0, -${currentY}px, 0)`;
      }

      const currentIndex = Math.floor(
        (currentY + viewportHeight / 2) / ITEM_HEIGHT
      );
      if (currentIndex !== lastTickIndex && currentIndex >= 0) {
        lastTickIndex = currentIndex;
        soundEngine.playTick(t);
      }

      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        // Brief dramatic pause with reticle locked onto the winner before exploding into full splash!
        setReticleLocked(true);
        lockTimeout = setTimeout(() => {
          soundEngine.playLockIn(playerIndex);
          setReticleLocked(false);
          setRevealFlashKey((k) => k + 1);
          setJustRevealed(true);
          onSpinCompleteRef.current(player.id, spinJob.winner);
          flashTimeout = setTimeout(() => setJustRevealed(false), 1100);
        }, 360);
      }
    };

    rafId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(rafId);
      if (lockTimeout) clearTimeout(lockTimeout);
      if (flashTimeout) clearTimeout(flashTimeout);
    };
  }, [spinJob, isSpinning, player.id, playerIndex]);

  return (
    <div
      className="group relative flex flex-col rounded-2xl border bg-[#0A101D] overflow-hidden transition-colors duration-200"
      style={{
        borderColor: isSpinning
          ? player.accentHex
          : champion
            ? `${player.accentHex}88`
            : "rgba(200, 170, 110, 0.22)",
        boxShadow: isSpinning
          ? `0 0 24px ${player.accentGlow}`
          : champion
            ? `0 12px 32px rgba(0, 0, 0, 0.55), 0 0 18px ${player.accentGlow}`
            : "0 10px 28px rgba(0, 0, 0, 0.4)",
      }}
    >
      {/* Top Hextech Player Header */}
      <div className="relative z-20 flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#070B14]/90">
        <div className="flex items-center gap-2.5">
          <span
            className="w-2.5 h-2.5 rounded-full shadow-sm"
            style={{
              backgroundColor: player.accentHex,
              boxShadow: `0 0 12px ${player.accentHex}`,
            }}
          />
          <h2 className="font-[family-name:var(--font-cinzel)] text-lg font-bold tracking-wider text-[#F0E6D2]">
            {player.name}
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          {champion && !isSpinning && (
            <button
              type="button"
              onClick={() => onPreviewSplash(player, champion)}
              title="Ver Splash Art em tela cheia"
              className="p-1.5 rounded-lg border border-white/10 bg-white/5 text-[#A09B8C] hover:text-[#F0E6D2] hover:border-[#C8AA6E]/50 transition cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onRollSolo(player.id)}
            disabled={isSpinning || !canRoll}
            title={`Sortear só ${player.name}`}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/10 bg-white/5 text-xs font-semibold text-[#F0E6D2] hover:border-[#C8AA6E]/60 hover:bg-[#C8AA6E]/15 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
          >
            <Dices className="w-3.5 h-3.5" style={{ color: player.accentHex }} />
            <span>Sortear</span>
          </button>
        </div>
      </div>

      {/* Main Dramatic Viewport (Idle / Spinning Reel / Full Splash Reveal) */}
      <div
        ref={viewportRef}
        className="relative h-[430px] sm:h-[460px] w-full overflow-hidden bg-[#060911]"
        style={{ contain: "layout paint" }}
      >
        {/* STATE 1: SPINNING ROULETTE REEL */}
        {isSpinning && spinJob && (
          <div className="relative h-full w-full overflow-hidden">
            {/* Top & Bottom dramatic dark fade masks */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-28 z-20 bg-gradient-to-b from-[#060911] via-[#060911]/80 to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 z-20 bg-gradient-to-t from-[#060911] via-[#060911]/80 to-transparent" />

            {/* Center Targeting Reticle */}
            <div
              className={`pointer-events-none absolute inset-x-3 top-1/2 -translate-y-1/2 z-30 h-[112px] rounded-xl border-2 transition-[transform,border-color] duration-200 ${
                reticleLocked ? "scale-[1.02]" : ""
              }`}
              style={{
                borderColor: reticleLocked ? "#F9F1DF" : player.accentHex,
                boxShadow: reticleLocked
                  ? `0 0 24px ${player.accentHex}`
                  : `0 0 12px ${player.accentGlow}`,
              }}
            >
              {/* Left & Right Golden Pointers */}
              <div
                className="absolute -left-2.5 top-1/2 -translate-y-1/2 w-0 h-0 border-y-[8px] border-y-transparent border-l-[10px]"
                style={{
                  borderLeftColor: reticleLocked ? "#F9F1DF" : player.accentHex,
                }}
              />
              <div
                className="absolute -right-2.5 top-1/2 -translate-y-1/2 w-0 h-0 border-y-[8px] border-y-transparent border-r-[10px]"
                style={{
                  borderRightColor: reticleLocked ? "#F9F1DF" : player.accentHex,
                }}
              />
            </div>

            {/* Moving Strip */}
            <div ref={stripRef} className="will-change-transform px-4">
              {spinJob.strip.map((champ, idx) => (
                <div
                  key={`${spinJob.id}-${idx}-${champ.id}`}
                  style={{ height: `${ITEM_HEIGHT}px` }}
                  className="flex items-center gap-3.5 px-3 py-2"
                >
                  <div className="relative w-20 h-20 shrink-0 rounded-xl overflow-hidden border border-[#C8AA6E]/35 bg-[#0D1526]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveChampionImageUrl(champ.icon)}
                      alt={champ.name}
                      width={80}
                      height={80}
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-[family-name:var(--font-cinzel)] text-lg font-bold text-[#F0E6D2] truncate">
                      {champ.name}
                    </p>
                    <p className="text-xs text-[#A09B8C] capitalize truncate">
                      {champ.title}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {champ.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/8 text-[#C8AA6E]"
                        >
                          {CLASS_LABEL_MAP[tag]}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STATE 2: REVEALED CHAMPION (FULL-BLEED LOL LOADING SCREEN ART!) */}
        {!isSpinning && champion && (
          <div key={`${champion.id}-${revealFlashKey}`} className="relative h-full w-full">
            {/* Full-bleed loading screen splash */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolveChampionImageUrl(champion.loading)}
              alt={champion.name}
              className="h-full w-full object-cover object-top animate-splash-settle"
            />

            {/* Dramatic Gradient Vignette */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060911] via-[#060911]/35 to-black/25" />

            {/* Subtle Hextech inner frame */}
            <div
              className="pointer-events-none absolute inset-2.5 rounded-xl border"
              style={{ borderColor: `${player.accentHex}45` }}
            />

            {/* Shockwave + Golden Flash on Reveal */}
            {justRevealed && (
              <>
                <div
                  className="pointer-events-none absolute inset-0 z-30 animate-reveal-flash"
                  style={{
                    background: `radial-gradient(circle, #FFF8E7 0%, ${player.accentHex} 55%, transparent 100%)`,
                  }}
                />
                <div
                  className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full border-4 z-30 animate-shockwave"
                  style={{ borderColor: player.accentHex }}
                />
              </>
            )}

            {/* Floating golden sparks */}
            <div className="pointer-events-none absolute inset-x-0 bottom-20 h-32 overflow-hidden z-10">
              {[15, 34, 52, 71, 86].map((leftPct, i) => (
                <span
                  key={leftPct}
                  className="absolute bottom-0 w-1.5 h-1.5 rounded-full"
                  style={{
                    left: `${leftPct}%`,
                    backgroundColor: i % 2 === 0 ? "#F9F1DF" : player.accentHex,
                    boxShadow: `0 0 10px ${player.accentHex}`,
                    animation: `emberFloat ${2.4 + i * 0.45}s ease-out ${i * 0.35}s infinite`,
                  }}
                />
              ))}
            </div>

            {/* Champion Name, Title & Class Badges */}
            <div className="absolute inset-x-0 bottom-0 z-20 p-5 text-center">
              <div className="mb-2 flex items-center justify-center gap-1.5 flex-wrap">
                {champion.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-[0.16em] bg-[#060911]/80 border border-[#C8AA6E]/45 text-[#E8D5B0] backdrop-blur-sm"
                  >
                    {CLASS_LABEL_MAP[tag]}
                  </span>
                ))}
              </div>

              <h3 className="font-[family-name:var(--font-cinzel)] text-3xl sm:text-4xl font-extrabold uppercase text-transparent bg-clip-text bg-gradient-to-b from-[#FFFDF7] via-[#F0E6D2] to-[#C8AA6E] drop-shadow-[0_4px_18px_rgba(0,0,0,0.95)] animate-name-reveal">
                {champion.name}
              </h3>

              <p className="mt-1 text-xs sm:text-sm italic text-[#C8C3B6] capitalize drop-shadow">
                {champion.title}
              </p>
            </div>
          </div>
        )}

        {/* STATE 3: IDLE (WAITING FOR ROLL) */}
        {!isSpinning && !champion && (
          <div className="relative h-full w-full flex flex-col items-center justify-center p-6 text-center">
            <div
              className="pointer-events-none absolute w-56 h-56 rounded-full blur-3xl opacity-20"
              style={{ backgroundColor: player.accentHex }}
            />
            <div
              className="relative mb-5 flex items-center justify-center w-20 h-20 rounded-2xl border bg-[#0B1324]/80 rotate-45 shadow-lg"
              style={{ borderColor: `${player.accentHex}55` }}
            >
              <Swords
                className="w-9 h-9 -rotate-45 opacity-80"
                style={{ color: player.accentHex }}
              />
            </div>

            <p className="font-[family-name:var(--font-cinzel)] text-lg font-bold tracking-wider text-[#F0E6D2]">
              Aguardando Campeão
            </p>
            <p className="mt-1.5 text-xs text-[#8C887E] max-w-[210px]">
              Clique abaixo para sortear só para{" "}
              <span className="text-[#F0E6D2] font-medium">{player.name}</span>{" "}
              ou use &ldquo;Sortear os 3&rdquo;.
            </p>

            <button
              type="button"
              onClick={() => onRollSolo(player.id)}
              disabled={!canRoll}
              className="mt-6 flex items-center gap-2 px-5 py-2.5 rounded-xl border text-xs font-bold uppercase tracking-[0.16em] text-[#F0E6D2] bg-white/5 hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
              style={{
                borderColor: `${player.accentHex}80`,
                boxShadow: `0 0 20px ${player.accentGlow}`,
              }}
            >
              <Dices
                className="w-4 h-4"
                style={{ color: player.accentHex }}
              />
              Sortear {player.name}
            </button>
          </div>
        )}
      </div>

      {/* Dedicated Challenge Build bar for this player (Forced Build / Role Swap) */}
      {champion && !isSpinning && onOpenRandomBuild && (
        <div className="relative z-20 px-4 py-2.5 border-t border-amber-400/25 bg-gradient-to-r from-amber-500/12 via-amber-400/10 to-amber-500/12">
          <button
            type="button"
            onClick={() => onOpenRandomBuild(player, champion)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-amber-400/50 bg-[#0A101D]/90 text-xs font-extrabold uppercase tracking-[0.14em] text-amber-200 hover:bg-amber-500/20 hover:border-amber-300 transition cursor-pointer shadow-[0_0_20px_rgba(245,158,11,0.18)]"
          >
            <Hammer className="w-3.5 h-3.5 text-amber-400" />
            <span>Ver Build do Desafio</span>
          </button>
        </div>
      )}

      {/* Card Footer: Reroll Control & Rolled History */}
      <div className="relative z-20 flex items-center justify-between gap-2 px-4 py-3 border-t border-white/10 bg-[#070B14]/95">
        {/* Reroll History (previous rolled champs) */}
        <div className="flex items-center gap-1.5 min-w-0">
          {history.length > 0 ? (
            <>
              <span className="text-[10px] uppercase tracking-wider text-[#7A776E] shrink-0">
                Antes:
              </span>
              <div className="flex items-center -space-x-1.5 overflow-hidden">
                {history.slice(-4).map((prevChamp, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={`${prevChamp.id}-${i}`}
                    src={resolveChampionImageUrl(prevChamp.icon)}
                    alt={prevChamp.name}
                    title={`Trocou ${prevChamp.name}`}
                    className="w-6 h-6 rounded-full border border-[#070B14] opacity-75 grayscale hover:grayscale-0 hover:opacity-100 transition"
                  />
                ))}
              </div>
            </>
          ) : (
            <span className="text-[11px] text-[#6E6B64]">
              {isSpinning
                ? "Girando roleta..."
                : champion
                  ? "Campeão travado"
                  : "Pronto pro Arena"}
            </span>
          )}
        </div>

        {/* Right Footer Actions: Build OP.GG + Reroll */}
        <div className="flex items-center gap-1.5 shrink-0">
          {champion && !isSpinning && (
            <a
              href={getOpggArenaUrl(champion.id)}
              target="_blank"
              rel="noopener noreferrer"
              title={`Ver melhores cartas e itens de ${champion.name} no OP.GG Arena`}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#0AC8B9]/40 bg-[#0AC8B9]/10 text-xs font-bold uppercase tracking-wider text-[#7CF3E8] hover:bg-[#0AC8B9]/20 hover:border-[#0AC8B9]/70 transition"
            >
              <span>Build</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}

          {/* Reroll Button */}
          <button
            type="button"
            onClick={() => onReroll(player.id)}
            disabled={isSpinning || !champion || rerollsLeft <= 0 || !canRoll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold uppercase tracking-wider transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            style={{
              borderColor:
                rerollsLeft > 0 && champion
                  ? "rgba(200, 170, 110, 0.55)"
                  : "rgba(255, 255, 255, 0.1)",
              backgroundColor:
                rerollsLeft > 0 && champion
                  ? "rgba(200, 170, 110, 0.14)"
                  : "rgba(255, 255, 255, 0.03)",
              color: rerollsLeft > 0 && champion ? "#F0E6D2" : "#7A776E",
            }}
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isSpinning ? "animate-spin" : ""}`}
            />
            <span className="tabular-nums">Reroll ({rerollsLeft})</span>
          </button>
        </div>
      </div>
    </div>
  );
}
