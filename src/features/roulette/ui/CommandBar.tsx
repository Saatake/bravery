"use client";

import { Dices } from "lucide-react";
import { PLAYERS, PlayerId } from "@/entities/player";

interface CommandBarProps {
  anySpinning: boolean;
  spinning: Record<PlayerId, boolean>;
  availableCount: number;
  focusedPlayerId: PlayerId | null;
  onRollAll: () => void;
  onRollSolo: (playerId: PlayerId) => void;
}

export function CommandBar({
  anySpinning,
  spinning,
  availableCount,
  focusedPlayerId,
  onRollAll,
  onRollSolo,
}: CommandBarProps) {
  return (
    <section className="flex flex-col lg:flex-row items-center justify-between gap-4 rounded-2xl border border-[#C8AA6E]/25 bg-[#0A101D] p-4 sm:p-5 shadow-[0_10px_30px_rgba(0,0,0,0.4)]">
      {/* Main Big CTA: SORTEAR OS 3 */}
      <button
        type="button"
        onClick={onRollAll}
        disabled={anySpinning || availableCount < 3}
        className="group relative w-full lg:w-auto overflow-hidden flex items-center justify-center gap-3 px-8 py-4 rounded-xl bg-gradient-to-r from-[#8A672C] via-[#D4B678] to-[#8A672C] text-[#090D16] font-[family-name:var(--font-cinzel)] text-base sm:text-lg font-extrabold uppercase tracking-[0.18em] shadow-[0_0_24px_rgba(200,170,110,0.28)] hover:brightness-110 active:scale-[0.985] disabled:opacity-45 disabled:cursor-not-allowed transition-[transform,filter,opacity] cursor-pointer"
      >
        {!anySpinning && (
          <span className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer" />
        )}
        <Dices className={`w-6 h-6 ${anySpinning ? "animate-spin" : ""}`} />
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
              onClick={() => onRollSolo(player.id)}
              disabled={spinning[player.id] || availableCount === 0}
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
  );
}
