"use client";

import { X } from "lucide-react";
import { resolveChampionImageUrl } from "../lib/ddragon";
import { CLASS_LABEL_MAP } from "../model/constants";
import { Champion } from "../model/types";

interface SplashPreviewModalProps {
  playerName: string;
  playerAccentHex: string;
  champion: Champion;
  onClose: () => void;
}

export function SplashPreviewModal({
  playerName,
  playerAccentHex,
  champion,
  onClose,
}: SplashPreviewModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative max-w-4xl w-full rounded-2xl overflow-hidden border border-[#C8AA6E]/50 bg-[#070B14] shadow-[0_0_80px_rgba(200,170,110,0.25)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-20 p-2 rounded-full bg-black/70 text-white hover:bg-black transition cursor-pointer"
          aria-label="Fechar prévia"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="relative aspect-video w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolveChampionImageUrl(champion.splash)}
            alt={champion.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060911] via-transparent to-black/30" />
          <div className="absolute bottom-0 inset-x-0 p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span
                className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-[0.2em] mb-2 bg-black/70 border"
                style={{
                  color: playerAccentHex,
                  borderColor: `${playerAccentHex}88`,
                }}
              >
                Campeão de {playerName}
              </span>
              <h2 className="font-[family-name:var(--font-cinzel)] text-3xl sm:text-5xl font-extrabold uppercase text-transparent bg-clip-text bg-gradient-to-b from-[#FFFDF7] to-[#C8AA6E]">
                {champion.name}
              </h2>
              <p className="text-sm sm:text-base italic text-[#D6D0C4] capitalize">
                {champion.title}
              </p>
            </div>
            <div className="flex gap-1.5">
              {champion.tags.map((t) => (
                <span
                  key={t}
                  className="px-2.5 py-1 rounded-lg bg-black/70 border border-[#C8AA6E]/40 text-xs font-semibold uppercase tracking-wider text-[#F0E6D2]"
                >
                  {CLASS_LABEL_MAP[t]}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
