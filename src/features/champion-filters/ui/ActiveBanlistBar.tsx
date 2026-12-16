"use client";

import { Ban } from "lucide-react";
import { ChampionClass, CLASS_LABEL_MAP } from "@/entities/champion";

interface ActiveBanlistBarProps {
  excludedClasses: ChampionClass[];
  excludedChampionIds: string[];
  onEdit: () => void;
}

export function ActiveBanlistBar({
  excludedClasses,
  excludedChampionIds,
  onEdit,
}: ActiveBanlistBarProps) {
  if (excludedClasses.length + excludedChampionIds.length === 0) {
    return null;
  }

  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/25 bg-rose-950/15 px-4 py-3 text-xs">
      <div className="flex flex-wrap items-center gap-2 text-[#D8D2C5]">
        <Ban className="w-4 h-4 text-rose-400 shrink-0" />
        <span className="font-semibold text-rose-200">Fora do sorteio:</span>
        {excludedClasses.map((cls) => (
          <span
            key={cls}
            className="px-2 py-0.5 rounded-md bg-rose-500/20 border border-rose-500/35 text-rose-200"
          >
            Classe: {CLASS_LABEL_MAP[cls]}
          </span>
        ))}
        {excludedChampionIds.length > 0 && (
          <span className="px-2 py-0.5 rounded-md bg-white/8 border border-white/15 text-[#E8DFCE]">
            {excludedChampionIds.length}{" "}
            {excludedChampionIds.length === 1
              ? "campeão banido"
              : "campeões banidos"}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={onEdit}
        className="text-[#C8AA6E] hover:underline font-semibold cursor-pointer"
      >
        Editar lista
      </button>
    </section>
  );
}
