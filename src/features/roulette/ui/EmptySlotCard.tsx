"use client";

import { Copy, UserPlus } from "lucide-react";
import { getSlotTheme } from "@/entities/session";

interface EmptySlotCardProps {
  slotIndex: number;
  roomCode: string;
  onCopyInvite: () => void;
  onSimulateJoin?: () => void;
}

// Placeholder exibido em sessoes publicas enquanto nenhum jogador ocupou este slot
export function EmptySlotCard({
  slotIndex,
  roomCode,
  onCopyInvite,
  onSimulateJoin,
}: EmptySlotCardProps) {
  const theme = getSlotTheme(slotIndex);

  return (
    <div
      className="relative flex flex-col rounded-2xl border border-dashed bg-[#0A101D]/60 backdrop-blur-md overflow-hidden transition-all duration-300"
      style={{
        borderColor: `${theme.accentHex}38`,
      }}
    >
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10 bg-[#070B14]/70">
        <div className="flex items-center gap-2.5">
          <span
            className="w-2.5 h-2.5 rounded-full opacity-40"
            style={{ backgroundColor: theme.accentHex }}
          />
          <h3 className="font-[family-name:var(--font-cinzel)] text-base font-bold tracking-wider uppercase text-[#7A776E]">
            Posição {slotIndex + 1}
          </h3>
        </div>
        <span className="text-[10px] uppercase tracking-[0.16em] text-[#6E6B64]">
          Livre
        </span>
      </div>

      <div className="relative h-[430px] sm:h-[460px] w-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[#080D19] via-[#0B1222] to-[#070B14]">
        <div
          className="mb-5 flex items-center justify-center w-20 h-20 rounded-2xl border border-dashed bg-[#0B1324]/70"
          style={{ borderColor: `${theme.accentHex}45` }}
        >
          <UserPlus
            className="w-8 h-8 opacity-65"
            style={{ color: theme.accentHex }}
          />
        </div>

        <p className="font-[family-name:var(--font-cinzel)] text-lg font-bold tracking-wider text-[#D8D2C5]">
          Aguardando Jogador
        </p>
        <p className="mt-1.5 text-xs text-[#8C887E] max-w-[230px]">
          Envie o código{" "}
          <span className="font-mono font-bold text-[#E8D2A0]">{roomCode}</span>{" "}
          para alguém entrar e aparecer aqui automaticamente.
        </p>

        <button
          type="button"
          onClick={onCopyInvite}
          className="mt-6 flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-bold uppercase tracking-[0.14em] text-[#E8DFCE] transition cursor-pointer"
        >
          <Copy className="w-3.5 h-3.5 text-[#C8AA6E]" />
          <span>Copiar código</span>
        </button>

        {onSimulateJoin && (
          <button
            type="button"
            onClick={onSimulateJoin}
            className="mt-2.5 text-xs text-[#A09B8C] hover:text-[#F0E6D2] transition cursor-pointer"
          >
            Simular 3º jogador
          </button>
        )}
      </div>

      <div className="flex items-center justify-between px-4 py-3 border-t border-white/10 bg-[#070B14]/80">
        <span className="text-[11px] text-[#6E6B64]">
          Slot vazio · entra ao vivo
        </span>
      </div>
    </div>
  );
}
