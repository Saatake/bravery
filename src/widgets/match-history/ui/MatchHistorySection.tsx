"use client";

import { useMemo, useState } from "react";
import {
  Award,
  Cloud,
  Flame,
  HardDrive,
  History,
  Skull,
  Trash2,
  Trophy,
} from "lucide-react";
import { resolveChampionImageUrl } from "@/entities/champion";
import { MatchOutcome, MatchRecord } from "@/entities/match";
import { StorageMode } from "@/entities/room";

interface MatchHistorySectionProps {
  matches: MatchRecord[];
  storageMode: StorageMode;
  onDeleteMatch: (id: string) => void;
  onClearAll: () => void;
}

type FilterOption = "all" | "first" | "second" | "third" | "fourth" | "loss";

const OUTCOME_META: Record<
  MatchOutcome,
  {
    label: string;
    badgeClass: string;
    borderClass: string;
  }
> = {
  first: {
    label: "1º Lugar",
    badgeClass:
      "bg-[#C8AA6E]/20 border-[#C8AA6E]/65 text-[#F9E7BE] shadow-[0_0_14px_rgba(200,170,110,0.2)]",
    borderClass: "border-l-[#C8AA6E]",
  },
  second: {
    label: "2º Lugar",
    badgeClass: "bg-slate-300/15 border-slate-300/50 text-slate-200",
    borderClass: "border-l-slate-300",
  },
  third: {
    label: "3º Lugar",
    badgeClass: "bg-amber-600/20 border-amber-500/55 text-amber-200",
    borderClass: "border-l-amber-500",
  },
  fourth: {
    label: "4º Lugar",
    badgeClass: "bg-[#0AC8B9]/15 border-[#0AC8B9]/50 text-[#7CF3E8]",
    borderClass: "border-l-[#0AC8B9]",
  },
  top4: {
    label: "Top 4",
    badgeClass: "bg-[#0AC8B9]/15 border-[#0AC8B9]/50 text-[#7CF3E8]",
    borderClass: "border-l-[#0AC8B9]",
  },
  loss: {
    label: "Derrota",
    badgeClass: "bg-rose-500/15 border-rose-500/45 text-rose-300",
    borderClass: "border-l-rose-500",
  },
};

function isPodiumOutcome(outcome: MatchOutcome): boolean {
  return outcome !== "loss";
}

function formatMatchDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function MatchHistorySection({
  matches,
  storageMode,
  onDeleteMatch,
  onClearAll,
}: MatchHistorySectionProps) {
  const [filter, setFilter] = useState<FilterOption>("all");
  const [confirmClear, setConfirmClear] = useState(false);

  const stats = useMemo(() => {
    const total = matches.length;
    let first = 0;
    let second = 0;
    let third = 0;
    let fourth = 0;
    let loss = 0;

    for (const m of matches) {
      if (m.outcome === "first") first++;
      else if (m.outcome === "second") second++;
      else if (m.outcome === "third") third++;
      else if (m.outcome === "fourth" || m.outcome === "top4") fourth++;
      else loss++;
    }

    const wins = first + second + third + fourth;
    const winrate = total > 0 ? Math.round((wins / total) * 100) : 0;
    const firstRate = total > 0 ? Math.round((first / total) * 100) : 0;

    let streak = 0;
    for (const m of matches) {
      if (isPodiumOutcome(m.outcome)) streak++;
      else break;
    }

    return {
      total,
      first,
      second,
      third,
      fourth,
      loss,
      wins,
      winrate,
      firstRate,
      streak,
    };
  }, [matches]);

  const filteredMatches = useMemo(() => {
    if (filter === "all") return matches;
    if (filter === "fourth") {
      return matches.filter(
        (m) => m.outcome === "fourth" || m.outcome === "top4"
      );
    }
    return matches.filter((m) => m.outcome === filter);
  }, [matches, filter]);

  return (
    <section className="rounded-2xl border border-[#C8AA6E]/25 bg-[#0A101D]/85 backdrop-blur-md p-5 sm:p-6 shadow-[0_14px_45px_rgba(0,0,0,0.45)] space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-[#C8AA6E]/20 to-[#0AC8B9]/10 border border-[#C8AA6E]/40">
            <Trophy className="w-5 h-5 text-[#C8AA6E]" />
          </div>
          <div>
            <h2 className="font-[family-name:var(--font-cinzel)] text-lg sm:text-xl font-bold tracking-wider text-[#F0E6D2]">
              Placar & Histórico do Trio
            </h2>
            <p className="text-xs text-[#8E897E]">
              Colocações 1º, 2º, 3º, 4º e derrotas (5º–8º)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            title={
              storageMode === "cloud"
                ? "Sincronizado no banco Upstash Redis na Vercel"
                : "Salvo neste navegador. Conecte Upstash Redis na Vercel para sincronizar entre os 3."
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
              storageMode === "cloud"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                : "border-white/10 bg-white/5 text-[#9C978A]"
            }`}
          >
            {storageMode === "cloud" ? (
              <>
                <Cloud className="w-3.5 h-3.5" />
                <span>Nuvem sincronizada</span>
              </>
            ) : (
              <>
                <HardDrive className="w-3.5 h-3.5" />
                <span>Salvo localmente</span>
              </>
            )}
          </span>

          {matches.length > 0 &&
            (confirmClear ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-rose-500/25 border border-rose-500/60 text-[11px] font-bold text-rose-200 hover:bg-rose-500/35 transition cursor-pointer"
                >
                  Confirmar limpar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-2 py-1 rounded-lg border border-white/10 text-[11px] text-[#9C978A] hover:text-white transition cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-white/10 text-[11px] text-[#8E897E] hover:text-rose-300 hover:border-rose-500/40 transition cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Limpar</span>
              </button>
            ))}
        </div>
      </div>

      {/* Placement Scoreboard Grid (1º, 2º, 3º, 4º, Derrota) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        <div className="rounded-xl border border-white/10 bg-[#060A14]/90 p-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-[#8E897E] font-semibold">
            Partidas
          </p>
          <p className="mt-1 font-[family-name:var(--font-cinzel)] text-2xl font-extrabold text-[#F0E6D2]">
            {stats.total}
          </p>
        </div>

        <div className="rounded-xl border border-[#C8AA6E]/40 bg-[#C8AA6E]/[0.08] p-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-[#C8AA6E] font-semibold flex items-center gap-1">
            <Trophy className="w-3 h-3" /> 1º Lugar
          </p>
          <p className="mt-1 font-[family-name:var(--font-cinzel)] text-2xl font-extrabold text-[#F9E7BE]">
            {stats.first}
          </p>
        </div>

        <div className="rounded-xl border border-slate-300/30 bg-slate-300/[0.06] p-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-slate-300 font-semibold flex items-center gap-1">
            <Award className="w-3 h-3" /> 2º Lugar
          </p>
          <p className="mt-1 font-[family-name:var(--font-cinzel)] text-2xl font-extrabold text-slate-100">
            {stats.second}
          </p>
        </div>

        <div className="rounded-xl border border-amber-600/35 bg-amber-600/[0.07] p-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-amber-400 font-semibold flex items-center gap-1">
            <Award className="w-3 h-3" /> 3º Lugar
          </p>
          <p className="mt-1 font-[family-name:var(--font-cinzel)] text-2xl font-extrabold text-amber-200">
            {stats.third}
          </p>
        </div>

        <div className="rounded-xl border border-[#0AC8B9]/30 bg-[#0AC8B9]/[0.06] p-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-[#0AC8B9] font-semibold flex items-center gap-1">
            <Award className="w-3 h-3" /> 4º Lugar
          </p>
          <p className="mt-1 font-[family-name:var(--font-cinzel)] text-2xl font-extrabold text-[#7CF3E8]">
            {stats.fourth}
          </p>
        </div>

        <div className="rounded-xl border border-rose-500/30 bg-rose-500/[0.06] p-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-rose-400 font-semibold flex items-center gap-1">
            <Skull className="w-3 h-3" /> Derrotas
          </p>
          <p className="mt-1 font-[family-name:var(--font-cinzel)] text-2xl font-extrabold text-rose-300">
            {stats.loss}
          </p>
        </div>

        <div className="col-span-2 sm:col-span-2 lg:col-span-1 rounded-xl border border-white/10 bg-[#060A14]/90 p-3">
          <p className="text-[10px] uppercase tracking-[0.14em] text-[#8E897E] font-semibold flex items-center gap-1">
            <Flame className="w-3 h-3 text-amber-400" /> Top 4
          </p>
          <p className="mt-1 font-[family-name:var(--font-cinzel)] text-2xl font-extrabold text-[#F0E6D2]">
            {stats.winrate}%
          </p>
        </div>
      </div>

      {/* Segmented Distribution Bar */}
      {stats.total > 0 && (
        <div className="space-y-1.5">
          <div className="h-2.5 w-full rounded-full overflow-hidden bg-white/5 flex">
            {stats.first > 0 && (
              <div
                style={{ width: `${(stats.first / stats.total) * 100}%` }}
                className="bg-gradient-to-r from-[#A68240] to-[#E6C886] transition-all duration-500"
                title={`1º Lugar: ${stats.first}`}
              />
            )}
            {stats.second > 0 && (
              <div
                style={{ width: `${(stats.second / stats.total) * 100}%` }}
                className="bg-slate-300 transition-all duration-500"
                title={`2º Lugar: ${stats.second}`}
              />
            )}
            {stats.third > 0 && (
              <div
                style={{ width: `${(stats.third / stats.total) * 100}%` }}
                className="bg-amber-500 transition-all duration-500"
                title={`3º Lugar: ${stats.third}`}
              />
            )}
            {stats.fourth > 0 && (
              <div
                style={{ width: `${(stats.fourth / stats.total) * 100}%` }}
                className="bg-[#0AC8B9] transition-all duration-500"
                title={`4º Lugar: ${stats.fourth}`}
              />
            )}
            {stats.loss > 0 && (
              <div
                style={{ width: `${(stats.loss / stats.total) * 100}%` }}
                className="bg-rose-500/80 transition-all duration-500"
                title={`Derrotas (5º–8º): ${stats.loss}`}
              />
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8E897E]">
            <span>
              Taxa de 1º Lugar:{" "}
              <strong className="text-[#E6C886]">{stats.firstRate}%</strong>
              {" · "}
              Sequência no Top 4:{" "}
              <strong className="text-amber-300">{stats.streak}</strong>
            </span>
            <span>
              Total no Top 4:{" "}
              <strong className="text-[#0AC8B9]">
                {stats.wins}/{stats.total}
              </strong>
            </span>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      {matches.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {(
            [
              { id: "all", label: `Todas (${stats.total})` },
              { id: "first", label: `1º (${stats.first})` },
              { id: "second", label: `2º (${stats.second})` },
              { id: "third", label: `3º (${stats.third})` },
              { id: "fourth", label: `4º (${stats.fourth})` },
              { id: "loss", label: `Derrotas (${stats.loss})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                filter === tab.id
                  ? "border-[#C8AA6E]/60 bg-[#C8AA6E]/15 text-[#F9E7BE]"
                  : "border-white/10 bg-white/[0.03] text-[#9C978A] hover:text-[#F0E6D2] hover:border-white/20"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Match History List */}
      {matches.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/10 bg-[#060A14]/60 py-10 px-4 text-center">
          <History className="w-8 h-8 text-[#C8AA6E]/45 mx-auto mb-2.5" />
          <p className="text-sm font-medium text-[#D6D0C4]">
            Nenhuma partida registrada ainda
          </p>
          <p className="mt-1 text-xs text-[#7E7A70] max-w-md mx-auto">
            Sorteie os 3 campeões acima e marque{" "}
            <span className="text-[#E6C886] font-semibold">1º</span>,{" "}
            <span className="text-slate-200 font-semibold">2º</span>,{" "}
            <span className="text-amber-300 font-semibold">3º</span>,{" "}
            <span className="text-[#0AC8B9] font-semibold">4º</span> ou{" "}
            <span className="text-rose-300 font-semibold">Derrota</span> para
            montar o placar!
          </p>
        </div>
      ) : filteredMatches.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#060A14]/60 py-8 text-center text-xs text-[#8E897E]">
          Nenhuma partida encontrada nessa colocação.
        </div>
      ) : (
        <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
          {filteredMatches.map((match) => {
            const meta = OUTCOME_META[match.outcome] || OUTCOME_META.loss;
            return (
              <div
                key={match.id}
                className={`flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl border border-white/10 border-l-4 ${meta.borderClass} bg-[#060A14]/85 px-4 py-3 hover:border-white/20 transition`}
              >
                {/* Left: Outcome + Date + Note */}
                <div className="flex items-center gap-3 min-w-[165px]">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold uppercase tracking-wider shrink-0 ${meta.badgeClass}`}
                  >
                    {match.outcome === "first" && (
                      <Trophy className="w-3.5 h-3.5" />
                    )}
                    {(match.outcome === "second" ||
                      match.outcome === "third" ||
                      match.outcome === "fourth" ||
                      match.outcome === "top4") && (
                      <Award className="w-3.5 h-3.5" />
                    )}
                    {match.outcome === "loss" && (
                      <Skull className="w-3.5 h-3.5" />
                    )}
                    {meta.label}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#7E7A70]">
                      {formatMatchDate(match.createdAt)}
                    </p>
                    {match.note && (
                      <p className="text-xs text-[#D6D0C4] truncate max-w-[180px]">
                        &ldquo;{match.note}&rdquo;
                      </p>
                    )}
                  </div>
                </div>

                {/* Middle: The 3 Champions */}
                <div className="grid grid-cols-3 gap-2 sm:gap-3 flex-1">
                  {(
                    [
                      {
                        label: "Kim",
                        color: "text-[#0AC8B9]",
                        pick: match.picks.kim,
                      },
                      {
                        label: "Edinho",
                        color: "text-[#C8AA6E]",
                        pick: match.picks.edinho,
                      },
                      {
                        label: "João Pedro",
                        color: "text-[#F43F5E]",
                        pick: match.picks.joao,
                      },
                    ] as const
                  ).map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center gap-2 rounded-lg bg-white/[0.03] border border-white/8 px-2 py-1.5 min-w-0"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={resolveChampionImageUrl(item.pick.icon)}
                        alt={item.pick.name}
                        className="w-8 h-8 rounded-md border border-[#C8AA6E]/30 shrink-0"
                      />
                      <div className="min-w-0">
                        <p
                          className={`text-[10px] font-bold uppercase tracking-wider truncate ${item.color}`}
                        >
                          {item.label}
                        </p>
                        <p className="text-xs font-semibold text-[#F0E6D2] truncate">
                          {item.pick.name}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Right: Delete */}
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onDeleteMatch(match.id)}
                    title="Apagar partida do histórico"
                    className="p-1.5 rounded-lg text-[#6E6B64] hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
