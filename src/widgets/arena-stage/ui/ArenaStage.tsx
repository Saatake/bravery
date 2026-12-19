"use client";

import { ArrowLeft } from "lucide-react";
import { Champion } from "@/entities/champion";
import { GeneratedArenaBuild } from "@/entities/item";
import { PLAYERS, PlayerConfig, PlayerId } from "@/entities/player";
import { PlayerRouletteCard, SpinJob } from "@/features/roulette";

interface ArenaStageProps {
  focusedPlayerId: PlayerId | null;
  currentChamps: Record<PlayerId, Champion | null>;
  history: Record<PlayerId, Champion[]>;
  rerolls: Record<PlayerId, number>;
  spinJobs: Record<PlayerId, SpinJob | null>;
  spinning: Record<PlayerId, boolean>;
  canRoll: boolean;
  lockedBuilds?: Partial<Record<PlayerId, GeneratedArenaBuild>>;
  onExitFocus: () => void;
  onSpinComplete: (playerId: PlayerId, winner: Champion) => void;
  onRollSolo: (playerId: PlayerId) => void;
  onReroll: (playerId: PlayerId) => void;
  onPreviewSplash: (player: PlayerConfig, champion: Champion) => void;
  onOpenRandomBuild?: (player: PlayerConfig, champion: Champion) => void;
}

export function ArenaStage({
  focusedPlayerId,
  currentChamps,
  history,
  rerolls,
  spinJobs,
  spinning,
  canRoll,
  lockedBuilds,
  onExitFocus,
  onSpinComplete,
  onRollSolo,
  onReroll,
  onPreviewSplash,
  onOpenRandomBuild,
}: ArenaStageProps) {
  if (focusedPlayerId) {
    const focusedIdx = PLAYERS.findIndex((p) => p.id === focusedPlayerId);
    const focusedPlayer = PLAYERS[focusedIdx];

    return (
      <section className="relative flex flex-col items-center gap-4 py-2">
        {/* Ambient Spotlight behind focused player (radial-gradient sem blur pesado) */}
        <div
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full opacity-25"
          style={{
            background: `radial-gradient(circle, ${focusedPlayer.accentHex} 0%, transparent 70%)`,
          }}
        />

        <div className="relative z-10 w-full max-w-[440px] flex items-center justify-between">
          <button
            type="button"
            onClick={onExitFocus}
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
            canRoll={canRoll}
            onSpinComplete={onSpinComplete}
            onRollSolo={onRollSolo}
            onReroll={onReroll}
            onPreviewSplash={onPreviewSplash}
            onOpenRandomBuild={
              lockedBuilds?.[focusedPlayer.id] ? onOpenRandomBuild : undefined
            }
          />
        </div>
      </section>
    );
  }

  return (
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
          canRoll={canRoll}
          onSpinComplete={onSpinComplete}
          onRollSolo={onRollSolo}
          onReroll={onReroll}
          onPreviewSplash={onPreviewSplash}
          onOpenRandomBuild={
            lockedBuilds?.[player.id] ? onOpenRandomBuild : undefined
          }
        />
      ))}
    </section>
  );
}
