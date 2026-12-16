"use client";

import { Lock, Shuffle, X } from "lucide-react";
import { ArenaChallenge } from "@/entities/challenge";

interface ChallengeBannerProps {
  challenge: ArenaChallenge;
  availableCount: number;
  disabled: boolean;
  onShuffle: () => void;
  onDisable: () => void;
}

export function ChallengeBanner({
  challenge,
  availableCount,
  disabled,
  onShuffle,
  onDisable,
}: ChallengeBannerProps) {
  return (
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
              · {availableCount} campeões liberados
            </span>
          </div>
          <p className="font-[family-name:var(--font-cinzel)] text-base sm:text-lg font-bold text-[#FFF5DD] leading-snug">
            {challenge.title}
          </p>
          <p className="text-xs text-amber-100/75">{challenge.description}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onShuffle}
          disabled={disabled}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-500/45 bg-amber-500/15 text-xs font-bold text-amber-200 hover:bg-amber-500/25 disabled:opacity-40 transition cursor-pointer"
        >
          <Shuffle className="w-3.5 h-3.5" />
          <span>Outro aleatório</span>
        </button>
        <button
          type="button"
          onClick={onDisable}
          disabled={disabled}
          title="Desativar modo Desafios"
          className="p-2 rounded-xl border border-white/10 bg-white/5 text-[#9C978A] hover:text-white hover:border-white/25 disabled:opacity-40 transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}
