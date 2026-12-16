"use client";

import { Award, CheckCircle2, Skull, Trophy } from "lucide-react";
import { Champion } from "@/entities/champion";
import { MatchOutcome } from "@/entities/match";
import { PlayerId } from "@/entities/player";

interface MatchRecorderBarProps {
  currentChamps: Record<PlayerId, Champion | null>;
  alreadyRecorded: boolean;
  matchNote: string;
  savingMatch: boolean;
  onNoteChange: (note: string) => void;
  onRecord: (outcome: MatchOutcome) => void;
  onRollNext: () => void;
}

export function MatchRecorderBar({
  currentChamps,
  alreadyRecorded,
  matchNote,
  savingMatch,
  onNoteChange,
  onRecord,
  onRollNext,
}: MatchRecorderBarProps) {
  return (
    <section className="rounded-2xl border border-[#C8AA6E]/35 bg-gradient-to-r from-[#0C1322] via-[#10182A] to-[#0C1322] p-4 sm:p-5 shadow-[0_10px_35px_rgba(0,0,0,0.4)]">
      {alreadyRecorded ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-emerald-300 text-sm font-semibold">
            <CheckCircle2 className="w-5 h-5" />
            <span>
              Partida registrada no placar! Bora pro próximo sorteio?
            </span>
          </div>
          <button
            type="button"
            onClick={onRollNext}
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
              onChange={(e) => onNoteChange(e.target.value)}
              maxLength={60}
              placeholder="Obs. opcional (ex: Azir carregou)"
              className="rounded-xl border border-white/15 bg-[#060A14] px-3.5 py-2 text-xs text-[#F0E6D2] placeholder-[#6B675E] focus:outline-none focus:border-[#C8AA6E] sm:w-56"
            />

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={savingMatch}
                onClick={() => onRecord("first")}
                className="flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-[#C8AA6E]/70 bg-[#C8AA6E]/20 text-xs font-bold uppercase tracking-wider text-[#F9E7BE] hover:bg-[#C8AA6E]/30 disabled:opacity-50 transition cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5 text-[#E6C886]" />
                <span>1º</span>
              </button>

              <button
                type="button"
                disabled={savingMatch}
                onClick={() => onRecord("second")}
                className="flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-slate-300/50 bg-slate-300/15 text-xs font-bold uppercase tracking-wider text-slate-200 hover:bg-slate-300/25 disabled:opacity-50 transition cursor-pointer"
              >
                <Award className="w-3.5 h-3.5 text-slate-300" />
                <span>2º</span>
              </button>

              <button
                type="button"
                disabled={savingMatch}
                onClick={() => onRecord("third")}
                className="flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-amber-600/60 bg-amber-600/15 text-xs font-bold uppercase tracking-wider text-amber-200 hover:bg-amber-600/25 disabled:opacity-50 transition cursor-pointer"
              >
                <Award className="w-3.5 h-3.5 text-amber-400" />
                <span>3º</span>
              </button>

              <button
                type="button"
                disabled={savingMatch}
                onClick={() => onRecord("fourth")}
                className="flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-[#0AC8B9]/60 bg-[#0AC8B9]/15 text-xs font-bold uppercase tracking-wider text-[#7CF3E8] hover:bg-[#0AC8B9]/25 disabled:opacity-50 transition cursor-pointer"
              >
                <Award className="w-3.5 h-3.5 text-[#0AC8B9]" />
                <span>4º</span>
              </button>

              <button
                type="button"
                disabled={savingMatch}
                onClick={() => onRecord("loss")}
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
  );
}
