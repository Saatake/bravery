"use client";

import { ExternalLink, Shield, X } from "lucide-react";
import {
  Champion,
  getOpggArenaUrl,
  resolveChampionImageUrl,
} from "@/entities/champion";
import { GeneratedArenaBuild } from "@/entities/item";

interface RandomBuildModalProps {
  playerName: string;
  playerAccentHex: string;
  champion: Champion;
  build: GeneratedArenaBuild;
  eventTitle: string;
  onClose: () => void;
}

/** Read-only locked build modal shown during Forced Build / Role Swap surprise events (no reroll allowed) */
export function RandomBuildModal({
  playerName,
  playerAccentHex,
  champion,
  build,
  eventTitle,
  onClose,
}: RandomBuildModalProps) {
  const allSlots = [
    ...(build.boot ? [{ label: "Bota", item: build.boot }] : []),
    ...build.items.map((item, idx) => ({
      label: `Item ${idx + 1}`,
      item,
    })),
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl rounded-2xl border border-[#C8AA6E]/45 bg-[#0A101D] p-6 shadow-[0_0_60px_rgba(200,170,110,0.18)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar build"
          className="absolute top-4 right-4 p-2 rounded-lg text-[#8E897E] hover:text-[#F0E6D2] hover:bg-white/10 transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3.5 pr-8 mb-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolveChampionImageUrl(champion.icon)}
            alt={champion.name}
            className="w-14 h-14 rounded-xl border border-[#C8AA6E]/50 object-cover shrink-0"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="text-[11px] font-bold uppercase tracking-[0.16em]"
                style={{ color: playerAccentHex }}
              >
                {playerName}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#C8AA6E]/15 border border-[#C8AA6E]/40 text-[10px] font-bold uppercase tracking-wider text-[#F9E7BE]">
                <Shield className="w-3 h-3 text-[#C8AA6E]" />
                {build.profileLabel}
              </span>
            </div>
            <h2 className="font-[family-name:var(--font-cinzel)] text-2xl font-bold text-[#F0E6D2] truncate">
              {champion.name}
            </h2>
            <p className="text-[11px] text-[#8E897E] mt-0.5">
              {eventTitle} · Build travada para esta partida
            </p>
          </div>
        </div>

        {/* 6 Locked Items */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {allSlots.map(({ label, item }) => (
            <div
              key={`${label}-${item.id}`}
              className="flex flex-col items-center text-center rounded-xl border border-white/10 bg-[#060A14] p-3"
            >
              <span className="text-[10px] uppercase tracking-[0.16em] text-[#7E7A70] mb-2">
                {label}
              </span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.icon}
                alt={item.name}
                className="w-12 h-12 rounded-lg border border-[#C8AA6E]/40 object-cover"
              />
              <p className="mt-2 text-xs font-semibold text-[#F0E6D2] line-clamp-2 min-h-[2rem]">
                {item.name}
              </p>
              <span className="mt-1 text-[11px] font-mono tabular-nums text-[#C8AA6E]/80">
                {item.gold}g
              </span>
            </div>
          ))}
        </div>

        {/* Prismatic note */}
        <p className="mt-4 rounded-lg border border-white/10 bg-[#060A14]/80 px-3 py-2 text-center text-[11px] text-[#A09B8C]">
          Sem itens Prismáticos — quando pegar um Prismático no jogo, você
          escolhe qual item acima substituir.
        </p>

        {/* Footer (no reroll build button!) */}
        <div className="mt-4 flex items-center justify-between gap-2.5 pt-4 border-t border-white/10">
          <a
            href={getOpggArenaUrl(champion.id)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#0AC8B9]/40 bg-[#0AC8B9]/10 text-xs font-bold uppercase tracking-wider text-[#7CF3E8] hover:bg-[#0AC8B9]/20 transition"
          >
            <span>Ver no OP.GG</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#8A672C] via-[#D4B678] to-[#8A672C] text-[#090D16] text-xs font-extrabold uppercase tracking-[0.14em] hover:brightness-110 transition cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
