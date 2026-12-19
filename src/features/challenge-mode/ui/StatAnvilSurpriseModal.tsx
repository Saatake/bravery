"use client";

import { useEffect, useState } from "react";
import {
  Anvil,
  Ban,
  Check,
  Crown,
  Hammer,
  Lock,
  RefreshCw,
  Shield,
  X,
  Zap,
} from "lucide-react";
import { Champion, resolveChampionImageUrl } from "@/entities/champion";
import { GeneratedArenaBuild } from "@/entities/item";
import { SurpriseEventId } from "@/entities/session";

export interface SurprisePlayerBuildEntry {
  slotId: string;
  playerName: string;
  accentHex: string;
  champion: Champion;
  build: GeneratedArenaBuild | null;
}

export interface ChairClaimMap {
  /** championId -> { slotId, playerName, accentHex } */
  [championId: string]: {
    slotId: string;
    playerName: string;
    accentHex: string;
  };
}

interface SurpriseEventModalProps {
  eventId: SurpriseEventId | null;
  open: boolean;
  onClose: () => void;
  /** Used by forced-build & dictator (list of players in the room) */
  playerBuilds: SurprisePlayerBuildEntry[];
  /** Used by musical-chairs & dictator */
  chairChampions: Champion[];
  chairClaims: ChairClaimMap;
  mySlotId: string | null;
  dictatorSlotId?: string | null;
  onClaimChair: (championId: string) => void;
  onAssignDictator?: (championId: string, targetSlotId: string) => void;
}

export function SurpriseEventModal({
  eventId,
  open,
  onClose,
  playerBuilds,
  chairChampions,
  chairClaims,
  mySlotId,
  dictatorSlotId,
  onClaimChair,
  onAssignDictator,
}: SurpriseEventModalProps) {
  // Smooth orbit angle for Musical Chairs (GPU transform only)
  const [angle, setAngle] = useState(0);

  useEffect(() => {
    if (!open || eventId !== "musical-chairs") return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setAngle((prev) => (prev + dt * 1.65) % (Math.PI * 2));
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [open, eventId]);

  if (!open || !eventId) return null;

  const myClaimedChampId = mySlotId
    ? Object.entries(chairClaims).find(([, v]) => v.slotId === mySlotId)?.[0] ??
      null
    : null;
  const allChairsClaimed =
    chairChampions.length > 0 &&
    chairChampions.every((c) => Boolean(chairClaims[c.id]));

  const isBuildEvent = eventId === "forced-build";
  const isChairsEvent = eventId === "musical-chairs";
  const isDictatorEvent = eventId === "dictator";

  const dictatorEntry = dictatorSlotId
    ? playerBuilds.find((p) => p.slotId === dictatorSlotId) ?? null
    : null;
  const isMeDictator = Boolean(
    mySlotId && dictatorSlotId && mySlotId === dictatorSlotId
  );
  const dictatorTargets = playerBuilds.filter(
    (p) => p.slotId !== dictatorSlotId
  );
  const nextDictatorTarget =
    dictatorTargets.find(
      (p) => !Object.values(chairClaims).some((c) => c.slotId === p.slotId)
    ) ?? null;

  const lockOverlayClose =
    (isChairsEvent && !allChairsClaimed) ||
    (isDictatorEvent && !allChairsClaimed);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#03050B]/88 overflow-y-auto"
      onClick={lockOverlayClose ? undefined : onClose}
    >
      {/* Initial golden impact flash */}
      <div
        className="pointer-events-none fixed inset-0 animate-surprise-flash"
        style={{
          background:
            "radial-gradient(circle at center, rgba(255,244,210,0.85) 0%, rgba(200,170,110,0.4) 38%, transparent 72%)",
        }}
      />

      {/* Dual expanding forge shockwave rings */}
      <div className="pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] h-[320px] sm:w-[420px] sm:h-[420px] rounded-full border-2 border-[#C8AA6E] animate-surprise-shockwave" />
      <div
        className="pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[260px] h-[260px] sm:w-[360px] sm:h-[360px] rounded-full border-2 border-[#0AC8B9] animate-surprise-shockwave"
        style={{ animationDelay: "120ms" }}
      />

      {/* Modal Container */}
      <div
        className={`relative z-10 w-full ${
          isBuildEvent
            ? "max-w-4xl"
            : isChairsEvent || isDictatorEvent
              ? "max-w-2xl"
              : "max-w-lg"
        } rounded-2xl border-2 border-[#C8AA6E]/80 bg-gradient-to-b from-[#13192B] via-[#0B101E] to-[#070B14] p-6 sm:p-8 text-center shadow-[0_0_90px_rgba(200,170,110,0.32),0_0_40px_rgba(10,200,185,0.18)] animate-anvil-slam my-auto`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Hextech corner accents */}
        <span className="pointer-events-none absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-[#F9E7BE] rounded-tl-2xl" />
        <span className="pointer-events-none absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-[#F9E7BE] rounded-tr-2xl" />
        <span className="pointer-events-none absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-[#0AC8B9] rounded-bl-2xl" />
        <span className="pointer-events-none absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-[#0AC8B9] rounded-br-2xl" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar evento surpresa"
          className="absolute top-3.5 right-3.5 p-2 rounded-lg text-[#8E897E] hover:text-[#F0E6D2] hover:bg-white/10 transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Top Pill */}
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border border-[#0AC8B9]/60 bg-[#0AC8B9]/15 text-[11px] font-bold uppercase tracking-[0.22em] text-[#7CF3E8] mb-4">
          <Zap className="w-3.5 h-3.5 text-[#0AC8B9]" />
          <span>Evento Surpresa da Rodada</span>
        </div>

        {/* === EVENT 1: BIGORNA === */}
        {eventId === "stat-anvils-only" && (
          <>
            <div className="relative mx-auto mb-5 w-24 h-24 flex items-center justify-center">
              <div className="pointer-events-none absolute inset-0 rounded-full border border-dashed border-[#C8AA6E]/50 animate-slow-orbit" />
              <div className="relative flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-[#C8AA6E]/30 via-[#182238] to-[#0AC8B9]/25 border border-[#C8AA6E]/70 shadow-[0_0_32px_rgba(200,170,110,0.3)]">
                <Anvil className="w-10 h-10 text-[#F9E7BE]" />
                <Hammer className="w-5 h-5 text-[#0AC8B9] absolute -top-2 -right-2" />
              </div>
            </div>

            <h2 className="font-[family-name:var(--font-cinzel)] text-3xl sm:text-4xl font-extrabold uppercase tracking-[0.16em] text-transparent bg-clip-text bg-gradient-to-b from-[#FFFDF7] via-[#F0DCAC] to-[#B68D40]">
              BIGORNA
            </h2>
            <p className="mt-2 text-sm sm:text-base font-semibold text-[#7CF3E8]">
              Proibido comprar itens nesta partida
            </p>

            <div className="mt-5 rounded-xl border border-[#C8AA6E]/30 bg-[#060911]/85 px-4 py-3.5 text-xs sm:text-sm text-[#D6D0C4] leading-relaxed flex items-start gap-3 text-left">
              <Ban className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <span>
                Todo o ouro do trio deve ir exclusivamente para{" "}
                <strong className="text-[#F9E7BE]">
                  Bigornas de Atributos (Stat Anvils)
                </strong>
                . Nada de botas, nada de itens lendários — só na força bruta da
                bigorna até o fim do Arena.
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mt-6 w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#8A672C] via-[#D4B678] to-[#8A672C] text-[#090D16] font-[family-name:var(--font-cinzel)] text-sm sm:text-base font-extrabold uppercase tracking-[0.18em] shadow-[0_0_30px_rgba(200,170,110,0.35)] hover:brightness-110 active:scale-[0.985] transition cursor-pointer"
            >
              Aceitar o Destino
            </button>
          </>
        )}

        {/* === EVENT 2: TROCA DE CADEIRAS (ORBITING CHAMPIONS — CLICK TO CLAIM, NO REROLL!) === */}
        {eventId === "musical-chairs" && (
          <>
            <h2 className="font-[family-name:var(--font-cinzel)] text-2xl sm:text-4xl font-extrabold uppercase tracking-[0.12em] text-transparent bg-clip-text bg-gradient-to-b from-[#FFFDF7] via-[#F0DCAC] to-[#B68D40]">
              TROCA DE CADEIRAS
            </h2>
            <p className="mt-1.5 text-sm font-semibold text-[#7CF3E8]">
              {allChairsClaimed
                ? "Todos os campeões foram pegos!"
                : myClaimedChampId
                  ? "Você já garantiu o seu! Aguardando o resto do time..."
                  : "Clique rápido no campeão que você quer pegar!"}
            </p>
            <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-500/15 border border-rose-500/40 text-xs font-semibold text-rose-200">
              <Lock className="w-3.5 h-3.5 text-rose-400" />
              <span>Sem Reroll nesta rodada — quem pegar, jogou!</span>
            </div>

            {/* Orbiting Arena Ring */}
            <div className="relative mx-auto mt-5 h-[290px] sm:h-[320px] w-full max-w-[480px] rounded-2xl border border-[#C8AA6E]/25 bg-[#060911]/90 overflow-hidden">
              {/* Subtle center ring */}
              <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full border border-dashed border-[#C8AA6E]/25" />

              {chairChampions.map((champ, idx) => {
                const claim = chairClaims[champ.id];
                const baseAngle =
                  angle + (idx * Math.PI * 2) / Math.max(chairChampions.length, 1);
                // Smooth elliptical orbit inside the box (stopped once claimed!)
                const radiusX = 132;
                const radiusY = 86;
                const x = claim
                  ? (idx - 1) * 145
                  : Math.cos(baseAngle) * radiusX;
                const y = claim ? 0 : Math.sin(baseAngle) * radiusY;
                const canClick = !claim && !myClaimedChampId;

                return (
                  <button
                    key={champ.id}
                    type="button"
                    disabled={!canClick}
                    onClick={() => canClick && onClaimChair(champ.id)}
                    style={{
                      transform: `translate(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px))`,
                      borderColor: claim ? claim.accentHex : "#C8AA6E",
                    }}
                    className={`absolute top-1/2 left-1/2 flex flex-col items-center w-28 p-2 rounded-xl border-2 bg-[#0C1324] transition-shadow ${
                      claim
                        ? "opacity-95 shadow-lg cursor-default"
                        : canClick
                          ? "hover:scale-105 cursor-pointer shadow-[0_0_24px_rgba(200,170,110,0.35)]"
                          : "opacity-60 cursor-not-allowed"
                    }`}
                  >
                    <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-[#C8AA6E]/40">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={resolveChampionImageUrl(champ.icon)}
                        alt={champ.name}
                        className="w-full h-full object-cover"
                      />
                      {claim && (
                        <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                          <Check className="w-7 h-7 text-emerald-300" />
                        </div>
                      )}
                    </div>
                    <p className="mt-1.5 font-[family-name:var(--font-cinzel)] text-xs font-bold text-[#F0E6D2] truncate w-full">
                      {champ.name}
                    </p>
                    {claim ? (
                      <span
                        className="mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider truncate max-w-full"
                        style={{
                          backgroundColor: `${claim.accentHex}26`,
                          color: claim.accentHex,
                        }}
                      >
                        {claim.playerName}
                      </span>
                    ) : (
                      <span className="mt-1 text-[10px] uppercase tracking-wider text-[#7CF3E8] font-bold">
                        Pegar
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {allChairsClaimed && (
              <button
                type="button"
                onClick={onClose}
                className="mt-5 w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#8A672C] via-[#D4B678] to-[#8A672C] text-[#090D16] font-[family-name:var(--font-cinzel)] text-sm sm:text-base font-extrabold uppercase tracking-[0.18em] shadow-[0_0_30px_rgba(200,170,110,0.35)] hover:brightness-110 transition cursor-pointer"
              >
                Confirmar Novos Campeões
              </button>
            )}
          </>
        )}

        {/* === EVENT 3: BUILD FORÇADA (LOCKED 6-ITEM ARENA BUILDS — NO PRISMATICS!) === */}
        {isBuildEvent && (
          <>
            <h2 className="font-[family-name:var(--font-cinzel)] text-2xl sm:text-4xl font-extrabold uppercase tracking-[0.12em] text-transparent bg-clip-text bg-gradient-to-b from-[#FFFDF7] via-[#F0DCAC] to-[#B68D40]">
              BUILD FORÇADA
            </h2>
            <p className="mt-1.5 text-sm font-semibold text-[#7CF3E8]">
              Build aleatória travada — siga os 6 itens sorteados (sem Prismáticos; se pegar um no jogo, escolha qual trocar)
            </p>

            {/* 3-Player Locked Builds Grid */}
            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3.5 text-left">
              {playerBuilds.map((entry) => {
                const slots = entry.build
                  ? [
                      ...(entry.build.boot ? [entry.build.boot] : []),
                      ...entry.build.items,
                    ]
                  : [];

                return (
                  <div
                    key={entry.slotId}
                    className="rounded-xl border border-white/10 bg-[#060A14]/90 p-3.5 flex flex-col gap-3"
                  >
                    {/* Player + Champ */}
                    <div className="flex items-center gap-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={resolveChampionImageUrl(entry.champion.icon)}
                        alt={entry.champion.name}
                        className="w-11 h-11 rounded-lg border border-[#C8AA6E]/45 object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p
                          className="text-[10px] font-bold uppercase tracking-wider truncate"
                          style={{ color: entry.accentHex }}
                        >
                          {entry.playerName}
                        </p>
                        <p className="font-[family-name:var(--font-cinzel)] text-sm font-bold text-[#F0E6D2] truncate">
                          {entry.champion.name}
                        </p>
                        {entry.build && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#C8AA6E]">
                            <Shield className="w-3 h-3" />
                            {entry.build.profileLabel}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* 6 Item Icons + Names */}
                    <div className="grid grid-cols-2 gap-1.5">
                      {slots.map((item, i) => (
                        <div
                          key={`${item.id}-${i}`}
                          title={`${item.name} (${item.gold}g)`}
                          className="flex items-center gap-1.5 rounded-lg border border-white/8 bg-[#0C1324] p-1.5 min-w-0"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.icon}
                            alt={item.name}
                            className="w-7 h-7 rounded border border-[#C8AA6E]/35 shrink-0"
                          />
                          <span className="text-[10px] leading-tight text-[#E6DFCF] line-clamp-2">
                            {item.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mt-6 w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#8A672C] via-[#D4B678] to-[#8A672C] text-[#090D16] font-[family-name:var(--font-cinzel)] text-sm sm:text-base font-extrabold uppercase tracking-[0.18em] shadow-[0_0_30px_rgba(200,170,110,0.35)] hover:brightness-110 active:scale-[0.985] transition cursor-pointer"
            >
              Aceitar o Destino
            </button>
          </>
        )}

        {/* === EVENT 4: O DITADOR (1 JOGADOR ESCOLHE OS CAMPEÕES DOS OUTROS 2 — SEM REROLL!) === */}
        {isDictatorEvent && (
          <>
            <div className="mx-auto mb-3 w-16 h-16 rounded-2xl bg-gradient-to-br from-[#C8AA6E]/30 via-[#182238] to-[#F43F5E]/20 border border-[#C8AA6E]/70 flex items-center justify-center shadow-[0_0_28px_rgba(200,170,110,0.3)]">
              <Crown className="w-8 h-8 text-[#F9E7BE]" />
            </div>

            <h2 className="font-[family-name:var(--font-cinzel)] text-2xl sm:text-4xl font-extrabold uppercase tracking-[0.12em] text-transparent bg-clip-text bg-gradient-to-b from-[#FFFDF7] via-[#F0DCAC] to-[#B68D40]">
              O DITADOR
            </h2>
            <p className="mt-1.5 text-sm font-semibold text-[#7CF3E8]">
              <strong
                style={{
                  color: dictatorEntry?.accentHex ?? "#F9E7BE",
                }}
              >
                {dictatorEntry?.playerName ?? "O Ditador"}
              </strong>{" "}
              decide o campeão dos outros 2 — e fica com o que sobrar!
            </p>
            <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-400/45 text-[11px] font-bold uppercase tracking-wider text-rose-200">
              <Lock className="w-3 h-3" />
              <span>Sem Reroll nesta rodada</span>
            </div>

            {/* Active instruction bar */}
            <div className="mt-5 rounded-xl border border-white/10 bg-[#060A14]/90 px-4 py-3 text-xs sm:text-sm">
              {allChairsClaimed ? (
                <span className="font-bold text-[#7CF3E8]">
                  Decreto assinado! Todos os campeões foram definidos.
                </span>
              ) : isMeDictator && nextDictatorTarget ? (
                <span className="text-[#F0E6D2]">
                  Sua vez, Ditador! Clique no campeão para{" "}
                  <strong
                    className="text-base"
                    style={{ color: nextDictatorTarget.accentHex }}
                  >
                    {nextDictatorTarget.playerName}
                  </strong>
                  :
                </span>
              ) : (
                <span className="text-[#A09B8C]">
                  Aguardando{" "}
                  <strong
                    style={{ color: dictatorEntry?.accentHex ?? "#F9E7BE" }}
                  >
                    {dictatorEntry?.playerName ?? "o Ditador"}
                  </strong>{" "}
                  escolher os campeões...
                </span>
              )}
            </div>

            {/* 3 Static Rolled Champions to Assign */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {chairChampions.map((champ) => {
                const claim = chairClaims[champ.id];
                const canClick = Boolean(
                  !claim &&
                    isMeDictator &&
                    nextDictatorTarget &&
                    onAssignDictator
                );

                return (
                  <button
                    key={champ.id}
                    type="button"
                    disabled={!canClick}
                    onClick={() => {
                      if (canClick && nextDictatorTarget && onAssignDictator) {
                        onAssignDictator(champ.id, nextDictatorTarget.slotId);
                      }
                    }}
                    className={`group relative rounded-2xl border-2 overflow-hidden flex flex-col items-center p-3 transition-all duration-200 ${
                      claim
                        ? "bg-[#0B1222]/90"
                        : canClick
                          ? "bg-[#0D1528] border-[#C8AA6E]/60 hover:border-[#F9E7BE] hover:scale-[1.03] active:scale-[0.98] cursor-pointer shadow-[0_0_24px_rgba(200,170,110,0.2)]"
                          : "bg-[#090F1D]/80 border-white/10 opacity-85 cursor-default"
                    }`}
                    style={
                      claim
                        ? {
                            borderColor: claim.accentHex,
                            boxShadow: `0 0 24px ${claim.accentHex}33`,
                          }
                        : undefined
                    }
                  >
                    <div className="relative w-24 h-24 rounded-xl overflow-hidden border border-white/15 bg-[#060911]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={resolveChampionImageUrl(champ.icon)}
                        alt={champ.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <p className="mt-2.5 font-[family-name:var(--font-cinzel)] text-base font-bold text-[#F0E6D2]">
                      {champ.name}
                    </p>
                    <p className="text-[11px] text-[#8E897E] capitalize line-clamp-1">
                      {champ.title}
                    </p>

                    <div className="mt-3 w-full">
                      {claim ? (
                        <div
                          className="w-full py-1.5 px-2.5 rounded-lg text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5"
                          style={{
                            backgroundColor: `${claim.accentHex}22`,
                            color: claim.accentHex,
                            border: `1px solid ${claim.accentHex}66`,
                          }}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span className="truncate">{claim.playerName}</span>
                        </div>
                      ) : canClick && nextDictatorTarget ? (
                        <div
                          className="w-full py-1.5 px-2.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition group-hover:brightness-110"
                          style={{
                            backgroundColor: `${nextDictatorTarget.accentHex}20`,
                            color: nextDictatorTarget.accentHex,
                            border: `1px solid ${nextDictatorTarget.accentHex}55`,
                          }}
                        >
                          Dar para {nextDictatorTarget.playerName}
                        </div>
                      ) : (
                        <div className="w-full py-1.5 px-2.5 rounded-lg text-[11px] font-medium text-[#6E6B64] border border-white/8 bg-white/3">
                          Disponível
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {allChairsClaimed && (
              <button
                type="button"
                onClick={onClose}
                className="mt-6 w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#8A672C] via-[#D4B678] to-[#8A672C] text-[#090D16] font-[family-name:var(--font-cinzel)] text-sm sm:text-base font-extrabold uppercase tracking-[0.18em] shadow-[0_0_30px_rgba(200,170,110,0.35)] hover:brightness-110 active:scale-[0.985] transition cursor-pointer"
              >
                Confirmar Escolhas
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

const BANNER_COPY: Record<
  SurpriseEventId,
  { title: string; subtitle: string }
> = {
  "stat-anvils-only": {
    title: "BIGORNA — Proibido comprar itens",
    subtitle: "Apenas Bigorna de Atributos até o fim da partida",
  },
  "musical-chairs": {
    title: "TROCA DE CADEIRAS — Sem Reroll",
    subtitle: "Campeões trocados na corrida · rerolls travados nesta rodada",
  },
  "forced-build": {
    title: "BUILD FORÇADA — Itens travados",
    subtitle:
      "Clique em Ver Build do Desafio no seu card para ver seus 6 itens (sem Prismáticos)",
  },
  dictator: {
    title: "O DITADOR — Sem Reroll",
    subtitle: "Um jogador decidiu o campeão dos outros 2 · sem reroll",
  },
};

interface SurpriseEventActiveBannerProps {
  eventId: SurpriseEventId;
  onReopen: () => void;
  onDismiss: () => void;
}

export function SurpriseEventActiveBanner({
  eventId,
  onReopen,
  onDismiss,
}: SurpriseEventActiveBannerProps) {
  const copy = BANNER_COPY[eventId];

  return (
    <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#0AC8B9]/55 bg-gradient-to-r from-[#0B1C28] via-[#131828] to-[#1E170C] px-4 sm:px-5 py-3.5 shadow-[0_0_28px_rgba(10,200,185,0.16)]">
      <button
        type="button"
        onClick={onReopen}
        className="flex items-center gap-3 text-left min-w-0 cursor-pointer group"
      >
        <div className="p-2 rounded-xl bg-[#0AC8B9]/15 border border-[#0AC8B9]/50 shrink-0">
          {eventId === "stat-anvils-only" && (
            <Anvil className="w-5 h-5 text-[#7CF3E8]" />
          )}
          {eventId === "musical-chairs" && (
            <RefreshCw className="w-5 h-5 text-[#7CF3E8]" />
          )}
          {eventId === "forced-build" && (
            <Hammer className="w-5 h-5 text-[#7CF3E8]" />
          )}
          {eventId === "dictator" && (
            <Crown className="w-5 h-5 text-[#7CF3E8]" />
          )}
        </div>
        <div className="min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#0AC8B9]">
            Evento Surpresa Ativo
          </span>
          <p className="font-[family-name:var(--font-cinzel)] text-base font-bold text-[#FFF5DD] group-hover:text-white transition">
            {copy.title}
          </p>
          <p className="text-xs text-[#A09B8C]">{copy.subtitle}</p>
        </div>
      </button>

      <button
        type="button"
        onClick={onDismiss}
        title="Dispensar aviso"
        className="self-end sm:self-center p-2 rounded-xl border border-white/10 bg-white/5 text-[#9C978A] hover:text-white hover:border-white/25 transition cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </section>
  );
}
