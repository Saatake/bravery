"use client";

import { Flame, Shuffle, X, Zap } from "lucide-react";
import { ArenaChallenge } from "@/entities/challenge";
import { SurpriseEventId } from "@/entities/session";

const SURPRISE_SUMMARY: Record<
  SurpriseEventId,
  { title: string; detail: string }
> = {
  "stat-anvils-only": {
    title: "BIGORNA",
    detail: "Proibido comprar itens, só Bigorna de Atributos",
  },
  "musical-chairs": {
    title: "TROCA DE CADEIRAS",
    detail: "Campeões trocados na corrida, sem reroll",
  },
  "forced-build": {
    title: "BUILD FORÇADA",
    detail: "6 itens travados no botão Ver Build do Desafio",
  },
  dictator: {
    title: "O DITADOR",
    detail: "Um jogador escolheu os campeões do time, sem reroll",
  },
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

  const eventCopy = surpriseEvent ? SURPRISE_SUMMARY[surpriseEvent] : null;

  return (
    <div className="flex flex-wrap items-center gap-2.5 -my-1">
      {challenge && (
        <div className="flex flex-1 min-w-[280px] items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/[0.08] px-3.5 py-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Flame className="w-4 h-4 text-amber-400 shrink-0" />
            <p className="text-amber-100 leading-snug">
              <strong className="font-bold text-amber-50">
                {challenge.title}:
              </strong>{" "}
              <span className="text-amber-200/85">{challenge.description}</span>{" "}
              <span className="text-[11px] text-amber-300/70 tabular-nums whitespace-nowrap">
                ({availableCount} liberados)
              </span>
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onShuffleChallenge}
              disabled={disabled}
              title="Sortear outro desafio"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-amber-400/30 bg-amber-500/15 hover:bg-amber-500/25 text-[11px] font-semibold text-amber-100 transition cursor-pointer disabled:opacity-40"
            >
              <Shuffle className="w-3 h-3" />
              <span className="hidden sm:inline">Trocar</span>
            </button>
            <button
              type="button"
              onClick={onDisableChallenge}
              disabled={disabled}
              title="Desativar desafio"
              className="p-1.5 rounded-lg hover:bg-amber-400/20 text-amber-200/80 hover:text-white transition cursor-pointer disabled:opacity-40"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {eventCopy && (
        <div className="flex flex-1 min-w-[280px] items-center justify-between gap-3 rounded-xl border border-[#0AC8B9]/45 bg-[#0AC8B9]/[0.08] px-3.5 py-2 text-xs">
          <button
            type="button"
            onClick={onReopenSurprise}
            className="flex items-center gap-2 text-left min-w-0 cursor-pointer group"
          >
            <Zap className="w-4 h-4 text-[#0AC8B9] shrink-0" />
            <p className="text-[#7CF3E8] leading-snug">
              <strong className="font-bold text-[#E6FFFC] group-hover:underline">
                {eventCopy.title}:
              </strong>{" "}
              <span className="text-[#9EECE4]/85">{eventCopy.detail}</span>
            </p>
          </button>

          <button
            type="button"
            onClick={onDismissSurprise}
            title="Dispensar aviso"
            className="p-1.5 rounded-lg hover:bg-[#0AC8B9]/25 text-[#7CF3E8]/80 hover:text-white transition cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
