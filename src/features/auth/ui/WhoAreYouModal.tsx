"use client";

import { FormEvent, useState } from "react";
import { ArrowRight, Eye, UserCheck, Users } from "lucide-react";
import { PLAYERS, PlayerId } from "@/entities/player";

interface PrivateWhoAreYouModalProps {
  connectedSlots: Record<PlayerId, boolean>;
  claiming: boolean;
  errorMsg?: string | null;
  onClaim: (playerId: PlayerId) => void;
  onSpectate: () => void;
}

export function WhoAreYouModal({
  connectedSlots,
  claiming,
  errorMsg,
  onClaim,
  onSpectate,
}: PrivateWhoAreYouModalProps) {
  // Quem ja escolheu nao aparece mais na lista de selecao
  const availablePlayers = PLAYERS.filter((p) => !connectedSlots[p.id]);

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-[#03060D]/88 backdrop-blur-md">
      <div className="relative w-full max-w-md rounded-2xl border border-[#C8AA6E]/35 bg-[#090F1C]/98 shadow-[0_24px_80px_rgba(0,0,0,0.85)] overflow-hidden">
        <div
          className="h-1 w-full"
          style={{
            background:
              "linear-gradient(90deg, #0AC8B9 0%, #C8AA6E 50%, #F43F5E 100%)",
          }}
        />

        <div className="p-6 sm:p-7 flex flex-col gap-5">
          <div className="text-center flex flex-col items-center gap-2">
            <div className="w-11 h-11 rounded-xl border border-[#C8AA6E]/40 bg-[#C8AA6E]/10 flex items-center justify-center text-[#F0E6D2]">
              <Users className="w-5 h-5" />
            </div>
            <h2 className="font-[family-name:var(--font-cinzel)] text-xl sm:text-2xl font-black tracking-[0.12em] uppercase text-[#F0E6D2]">
              Quem é você?
            </h2>
            <p className="text-xs sm:text-sm text-[#A09B8C] max-w-xs">
              Escolha seu nome para a sala saber quem clicou primeiro nos eventos
              ao vivo.
            </p>
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-center text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          {availablePlayers.length > 0 ? (
            <div className="flex flex-col gap-2.5">
              {availablePlayers.map((player) => (
                <button
                  key={player.id}
                  type="button"
                  disabled={claiming}
                  onClick={() => onClaim(player.id)}
                  className="group relative flex items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition-all duration-150 cursor-pointer disabled:opacity-50 hover:scale-[1.01] active:scale-[0.99]"
                  style={{
                    borderColor: `${player.accentHex}45`,
                    backgroundColor: "rgba(10, 16, 29, 0.9)",
                  }}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{
                        backgroundColor: player.accentHex,
                        boxShadow: `0 0 10px ${player.accentHex}88`,
                      }}
                    />
                    <span className="font-[family-name:var(--font-cinzel)] text-base font-bold tracking-wider text-[#F0E6D2]">
                      {player.name}
                    </span>
                  </div>

                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider opacity-75 group-hover:opacity-100 transition"
                    style={{ color: player.accentHex }}
                  >
                    <span>Sou eu</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-white/10 bg-[#0A101D]/80 px-4 py-5 text-center flex flex-col items-center gap-2">
              <UserCheck className="w-6 h-6 text-[#0AC8B9]" />
              <p className="text-sm font-semibold text-[#F0E6D2]">
                Os 3 jogadores já entraram na sala
              </p>
              <p className="text-xs text-[#8E897E]">
                Se alguém fechar a aba, o nome volta a aparecer aqui na hora.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={onSpectate}
            className="inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-[#8E897E] hover:text-[#F0E6D2] transition cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Entrar só para assistir (espectador)</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface PublicNicknameModalProps {
  initialValue?: string;
  onConfirm: (nickname: string) => void;
}

export function PublicNicknameModal({
  initialValue = "",
  onConfirm,
}: PublicNicknameModalProps) {
  const [name, setName] = useState(initialValue);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) return;
    onConfirm(cleaned);
  };

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-[#03060D]/88 backdrop-blur-md">
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-md rounded-2xl border border-[#C8AA6E]/35 bg-[#090F1C]/98 shadow-[0_24px_80px_rgba(0,0,0,0.85)] overflow-hidden"
      >
        <div
          className="h-1 w-full"
          style={{
            background:
              "linear-gradient(90deg, #0AC8B9 0%, #C8AA6E 50%, #F43F5E 100%)",
          }}
        />

        <div className="p-6 sm:p-7 flex flex-col gap-5">
          <div className="text-center flex flex-col items-center gap-2">
            <div className="w-11 h-11 rounded-xl border border-[#C8AA6E]/40 bg-[#C8AA6E]/10 flex items-center justify-center text-[#F0E6D2]">
              <Users className="w-5 h-5" />
            </div>
            <h2 className="font-[family-name:var(--font-cinzel)] text-xl sm:text-2xl font-black tracking-[0.12em] uppercase text-[#F0E6D2]">
              Quem é você?
            </h2>
            <p className="text-xs sm:text-sm text-[#A09B8C] max-w-xs">
              Digite seu nome ou apelido para ocupar um lugar na roleta ao vivo.
            </p>
          </div>

          <input
            type="text"
            autoFocus
            maxLength={24}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Edinho, Kim, João..."
            className="w-full rounded-xl border border-white/15 bg-[#050A14] px-4 py-3 text-sm text-[#F0E6D2] placeholder-[#5B5A56] outline-none focus:border-[#C8AA6E]/70 transition"
          />

          <button
            type="submit"
            disabled={!name.trim()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold uppercase tracking-widest text-[#090E1A] transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              background:
                "linear-gradient(135deg, #F0E6D2 0%, #C8AA6E 60%, #9E7C3E 100%)",
            }}
          >
            <span>Entrar na Sala</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
