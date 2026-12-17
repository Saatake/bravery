"use client";

import {
  Flame,
  Lock,
  LogOut,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from "lucide-react";
import { ArenaChallenge } from "@/entities/challenge";
import { StorageMode } from "@/entities/room";

interface ArenaHeaderProps {
  storageMode: StorageMode;
  activeChallenge: ArenaChallenge | null;
  anySpinning: boolean;
  totalExcludedFilters: number;
  availableCount: number;
  soundOn: boolean;
  onResetFocus: () => void;
  onToggleChallenge: () => void;
  onOpenFilters: () => void;
  onToggleSound: () => void;
  onNewMatch: () => void;
  onLogout: () => void;
}

export function ArenaHeader({
  storageMode,
  activeChallenge,
  anySpinning,
  totalExcludedFilters,
  availableCount,
  soundOn,
  onToggleChallenge,
  onOpenFilters,
  onToggleSound,
  onNewMatch,
  onLogout,
}: ArenaHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#060911]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5 select-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/bravery-logo.jpg"
              alt="Bravery"
              className="w-7 h-7 rounded-lg border border-[#C8AA6E]/35 object-cover"
            />
            <span className="font-[family-name:var(--font-cinzel)] text-base sm:text-lg font-bold tracking-[0.2em] text-[#E8D2A0]">
              BRAVERY
            </span>
          </div>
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
            onClick={onToggleChallenge}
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
            onClick={onOpenFilters}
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
            <span className="text-[11px] text-[#8E897E]">{availableCount}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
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
            onClick={onNewMatch}
            disabled={anySpinning}
            title="Limpar mesa e resetar rerolls"
            className="p-2 rounded-lg text-[#9C978A] hover:text-[#F0E6D2] hover:bg-white/5 disabled:opacity-35 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onLogout}
            title="Sair"
            className="p-2 rounded-lg text-[#7E7A70] hover:text-rose-300 hover:bg-white/5 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
