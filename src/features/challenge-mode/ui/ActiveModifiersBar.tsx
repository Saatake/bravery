"use client";

import { Flame, Shuffle, X, Zap } from "lucide-react";
import { ArenaChallenge } from "@/entities/challenge";
import { SurpriseEventId } from "@/entities/session";

const SURPRISE_SHORT_LABELS: Record<SurpriseEventId, string> = {
  "stat-anvils-only": "BIGORNA (Só atributos)",
  "musical-chairs": "TROCA DE CADEIRAS (Sem reroll)",
  "forced-build": "BUILD FORÇADA (6 itens)",
  dictator: "O DITADOR (Sem reroll)",
};

interface ActiveModifiersBarProps {
  challenge: ArenaChallenge | null;
  availableCount: number;
  surpriseEvent: SurpriseEventId | null;
  disabled: boolean;
  onShuffleChallenge: () => void;
  onDisableChallenge: () => void;
  onReopenSurprise: () => void;
  onDismissSurprise: () => void;
}

export function ActiveModifiersBar({
  challenge,
  availableCount,
  surpriseEvent,
  disabled,
  onShuffleChallenge,
  onDisableChallenge,
  onReopenSurprise,
  onDismissSurprise,
}: ActiveModifiersBarProps) {
  if (!challenge && !surpriseEvent) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 -my-1">
      {challenge && (
        <div
          title={challenge.description}
          className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/45 bg-amber-500/12 px-3 py-1 text-xs text-amber-100"
        >
          <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="font-semibold truncate max-w-[180px] sm:max-w-[240px]">
            {challenge.title}
          </span>
          <span className="text-[10px] text-amber-300/75 tabular-nums">
            ({availableCount})
          </span>
          <button
            type="button"
            onClick={onShuffleChallenge}
            disabled={disabled}
            title="Sortear outro desafio"
            className="ml-0.5 p-0.5 rounded hover:bg-amber-400/20 text-amber-200 transition cursor-pointer disabled:opacity-40"
          >
            <Shuffle className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={onDisableChallenge}
            disabled={disabled}
            title="Desativar desafio"
            className="p-0.5 rounded hover:bg-amber-400/20 text-amber-200/80 hover:text-white transition cursor-pointer disabled:opacity-40"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {surpriseEvent && (
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#0AC8B9]/50 bg-[#0AC8B9]/12 px-3 py-1 text-xs text-[#7CF3E8]">
          <Zap className="w-3.5 h-3.5 text-[#0AC8B9] shrink-0" />
          <button
            type="button"
            onClick={onReopenSurprise}
            className="font-semibold hover:underline cursor-pointer truncate max-w-[220px] sm:max-w-[280px]"
          >
            {SURPRISE_SHORT_LABELS[surpriseEvent]}
          </button>
          <button
            type="button"
            onClick={onDismissSurprise}
            title="Dispensar aviso"
            className="p-0.5 rounded hover:bg-[#0AC8B9]/25 text-[#7CF3E8]/80 hover:text-white transition cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
}
