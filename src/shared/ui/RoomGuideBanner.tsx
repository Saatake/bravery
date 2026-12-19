"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Flame, Info, Zap } from "lucide-react";

const GUIDE_DISMISSED_KEY = "bravery-room-guide-dismissed-v4";

interface RoomGuideBannerProps {
  /** Adia a exibicao enquanto outro modal obrigatorio (ex: Quem e voce) estiver aberto */
  blocked?: boolean;
}

export function RoomGuideBanner({ blocked = false }: RoomGuideBannerProps) {
  const [mounted, setMounted] = useState(false);
  const [shouldShow, setShouldShow] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const dismissed = window.localStorage.getItem(GUIDE_DISMISSED_KEY);
      if (!dismissed) {
        setShouldShow(true);
      }
    } catch {
      setShouldShow(true);
    }
  }, []);

  if (!mounted || !shouldShow || blocked) return null;

  const handleDismiss = () => {
    setShouldShow(false);
    try {
      window.localStorage.setItem(GUIDE_DISMISSED_KEY, "1");
    } catch {
      // Ignora erro de storage
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bem-vindo à Sala"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        backgroundColor: "rgba(3, 6, 13, 0.86)",
        backdropFilter: "blur(6px)",
      }}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-[#C8AA6E]/55 bg-[#0A101D] p-6 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.9)] overflow-hidden"
      >
        <div
          className="absolute inset-x-0 top-0 h-1"
          style={{
            background:
              "linear-gradient(90deg, #0AC8B9 0%, #C8AA6E 50%, #F43F5E 100%)",
          }}
        />

        <div className="flex flex-col items-center text-center gap-2 mb-5">
          <div className="w-11 h-11 rounded-xl border border-[#C8AA6E]/40 bg-[#C8AA6E]/10 flex items-center justify-center text-[#F0E6D2]">
            <Info className="w-5 h-5" />
          </div>
          <h2 className="font-[family-name:var(--font-cinzel)] text-xl font-black tracking-[0.12em] uppercase text-[#F0E6D2]">
            Bem-vindo à Sala
          </h2>
          <p className="text-xs text-[#A09B8C]">
            Duas coisas rápidas antes de girar a roleta:
          </p>
        </div>

        <div className="flex flex-col gap-3 text-xs sm:text-sm text-[#D6D0C4] leading-relaxed">
          <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#060A14] p-3.5">
            <Flame className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p>
              <strong className="text-[#F0E6D2]">Desafios (opcional):</strong>{" "}
              ative no topo caso queira limitar a seleção de campeões com uma
              regra aleatória (tipo só corpo a corpo ou só uma letra).
            </p>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#060A14] p-3.5">
            <Zap className="w-4 h-4 text-[#0AC8B9] shrink-0 mt-0.5" />
            <p>
              <strong className="text-[#F0E6D2]">Eventos Aleatórios:</strong>{" "}
              mesmo com desafios desligados, às vezes pode cair um evento
              surpresa na rodada (Bigorna, Troca de Cadeiras, Build Forçada ou O
              Ditador).
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          className="mt-6 w-full py-3 px-6 rounded-xl bg-gradient-to-r from-[#8A672C] via-[#D4B678] to-[#8A672C] text-[#090D16] font-[family-name:var(--font-cinzel)] text-sm font-extrabold uppercase tracking-[0.16em] shadow-[0_0_24px_rgba(200,170,110,0.3)] hover:brightness-110 active:scale-[0.985] transition cursor-pointer"
        >
          Entendi!
        </button>
      </div>
    </div>,
    document.body
  );
}
