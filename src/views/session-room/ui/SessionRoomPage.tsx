"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Copy,
  Dices,
  Flame,
  Loader2,
  Lock,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  UserCheck,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Champion, SplashPreviewModal } from "@/entities/champion";
import { getSlotTheme } from "@/entities/session";
import { PublicNicknameModal } from "@/features/auth";
import { RandomBuildModal } from "@/features/build-generator";
import {
  ChallengeBanner,
  SurpriseEventActiveBanner,
  SurpriseEventModal,
} from "@/features/challenge-mode";
import { ActiveBanlistBar, FilterDrawer } from "@/features/champion-filters";
import {
  EmptySlotCard,
  PlayerRouletteCard,
  RouletteSlotPlayer,
} from "@/features/roulette";
import { useSessionRoom } from "../model/useSessionRoom";

interface SessionRoomPageProps {
  code: string;
  initialName?: string;
}

export function SessionRoomPage({ code, initialName }: SessionRoomPageProps) {
  const session = useSessionRoom(code, initialName);
  const [buildPreview, setBuildPreview] = useState<{
    player: RouletteSlotPlayer;
    champion: Champion;
  } | null>(null);

  if (session.status === "connecting") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-[#C8AA6E]">
          <Loader2 className="w-8 h-8 animate-spin" />
          <p className="font-[family-name:var(--font-cinzel)] text-sm tracking-widest uppercase">
            Conectando na sala {session.code}...
          </p>
        </div>
      </div>
    );
  }

  if (session.status === "not_found" || session.status === "error" || !session.room) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl border border-rose-500/35 bg-[#0A101D]/90 p-7 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-rose-400 mx-auto" />
          <h1 className="font-[family-name:var(--font-cinzel)] text-xl font-bold text-[#F0E6D2]">
            {session.status === "not_found"
              ? "Sessão não encontrada"
              : "Falha ao conectar"}
          </h1>
          <p className="text-sm text-[#A09B8C]">
            {session.status === "not_found"
              ? `A sala ${session.code} não existe ou já expirou.`
              : session.errorMsg}
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C8AA6E] text-[#090D16] text-xs font-bold uppercase tracking-wider hover:brightness-110 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar ao Lobby</span>
          </Link>
        </div>
      </div>
    );
  }

  const room = session.room;
  const occupiedSlots = room.slots.filter((s) => s.isOccupied);
  const excludedClasses = room.filters.excludedClasses;
  const excludedChampionIds = room.filters.excludedChampionIds;
  const totalExcludedFilters =
    excludedClasses.length + excludedChampionIds.length;

  const focusedSlot = room.focusedSlotId
    ? room.slots.find((s) => s.slotId === room.focusedSlotId && s.isOccupied)
    : null;

  const toSlotPlayer = (
    slotId: string,
    playerName: string,
    index: number
  ): RouletteSlotPlayer => ({
    id: slotId,
    name: playerName,
    ...getSlotTheme(index),
  });

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#060911]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              title="Voltar ao Lobby"
              className="p-1.5 rounded-lg text-[#9C978A] hover:text-[#F0E6D2] hover:bg-white/5 transition"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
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
            <button
              type="button"
              onClick={session.handleCopyInvite}
              title="Copiar código da sala"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-xs font-mono font-bold text-emerald-300 hover:bg-emerald-500/20 transition cursor-pointer"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>{room.code}</span>
              {session.copiedInvite ? (
                <Check className="w-3.5 h-3.5 text-emerald-300" />
              ) : (
                <Copy className="w-3 h-3 opacity-80" />
              )}
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={session.handleToggleChallenge}
              disabled={session.anySpinning}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer disabled:opacity-40 ${
                session.activeChallenge
                  ? "border-amber-500/60 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25"
                  : "border-white/10 bg-white/[0.04] text-[#D8D2C5] hover:border-amber-500/40 hover:text-amber-200"
              }`}
            >
              <Flame
                className={`w-3.5 h-3.5 ${
                  session.activeChallenge ? "text-amber-400" : "text-[#8E897E]"
                }`}
              />
              <span className="hidden sm:inline">Desafios</span>
            </button>

            <button
              type="button"
              onClick={() => session.setDrawerOpen(true)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer ${
                session.activeChallenge
                  ? "border-amber-500/45 bg-amber-500/10 text-amber-100"
                  : totalExcludedFilters > 0
                    ? "border-rose-500/45 bg-rose-500/10 text-rose-200"
                    : "border-white/10 bg-white/[0.04] text-[#D8D2C5] hover:border-white/25"
              }`}
            >
              {session.activeChallenge ? (
                <Lock className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#C8AA6E]" />
              )}
              <span className="hidden sm:inline">Filtros</span>
              <span className="text-[11px] text-[#8E897E]">
                {session.availableChampions.length}
              </span>
            </button>

            <button
              type="button"
              onClick={session.handleToggleSound}
              title={session.soundOn ? "Silenciar som" : "Ativar som"}
              className="p-2 rounded-lg text-[#9C978A] hover:text-[#F0E6D2] hover:bg-white/5 transition cursor-pointer"
            >
              {session.soundOn ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4 opacity-50" />
              )}
            </button>

            <button
              type="button"
              onClick={session.handleClearTable}
              disabled={session.anySpinning}
              title="Limpar mesa e resetar rerolls"
              className="p-2 rounded-lg text-[#9C978A] hover:text-[#F0E6D2] hover:bg-white/5 disabled:opacity-35 transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
        {session.myNickname && (
          <div className="flex items-center justify-end -mb-3">
            <button
              type="button"
              onClick={() => session.setNeedsNickname(true)}
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#0A101D]/85 px-3 py-1 text-[11px] font-medium text-[#A09B8C] hover:border-[#C8AA6E]/45 hover:text-[#F0E6D2] transition cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5 text-[#0AC8B9]" />
              <span>
                Você:{" "}
                <strong className="text-[#F0E6D2]">{session.myNickname}</strong>
              </span>
              <span className="text-[#5B5A56]">·</span>
              <span className="underline underline-offset-2">Trocar</span>
            </button>
          </div>
        )}

        {/* Command Bar */}
        <section className="flex flex-col lg:flex-row items-center justify-between gap-4 rounded-2xl border border-[#C8AA6E]/25 bg-[#0A101D] p-4 sm:p-5 shadow-[0_10px_30px_rgba(0,0,0,0.4)]">
          <button
            type="button"
            onClick={session.handleRollAll}
            disabled={
              session.anySpinning ||
              occupiedSlots.length === 0 ||
              session.availableChampions.length < occupiedSlots.length
            }
            className="group relative w-full lg:w-auto overflow-hidden flex items-center justify-center gap-3 px-8 py-4 rounded-xl bg-gradient-to-r from-[#8A672C] via-[#D4B678] to-[#8A672C] text-[#090D16] font-[family-name:var(--font-cinzel)] text-base sm:text-lg font-extrabold uppercase tracking-[0.18em] shadow-[0_0_35px_rgba(200,170,110,0.35)] hover:brightness-110 active:scale-[0.985] disabled:opacity-45 disabled:cursor-not-allowed transition cursor-pointer"
          >
            <span className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer" />
            <Dices
              className={`w-6 h-6 ${session.anySpinning ? "animate-spin" : ""}`}
            />
            <span>
              {session.anySpinning
                ? "Sorteando..."
                : occupiedSlots.length > 1
                  ? `Sortear os ${occupiedSlots.length}`
                  : "Sortear"}
            </span>
          </button>

          <div className="flex flex-wrap items-center justify-center gap-2 w-full lg:w-auto">
            {occupiedSlots.map((slot) => {
              const theme = getSlotTheme(slot.index);
              const isFocused = room.focusedSlotId === slot.slotId;
              return (
                <button
                  key={slot.slotId}
                  type="button"
                  onClick={() => session.handleRollSolo(slot.slotId)}
                  disabled={
                    session.spinning[slot.slotId] ||
                    session.availableChampions.length === 0
                  }
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold uppercase tracking-wider text-[#F0E6D2] hover:bg-white/10 disabled:opacity-40 transition cursor-pointer"
                  style={{
                    borderColor: isFocused
                      ? theme.accentHex
                      : `${theme.accentHex}55`,
                    backgroundColor: isFocused
                      ? theme.badgeBg
                      : "rgba(6, 10, 20, 0.9)",
                  }}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: theme.accentHex }}
                  />
                  <span>Só {slot.playerName}</span>
                </button>
              );
            })}
          </div>
        </section>

        {session.activeSurpriseEvent && session.showSurpriseBanner && (
          <SurpriseEventActiveBanner
            eventId={session.activeSurpriseEvent}
            onReopen={() => session.setShowSurpriseModal(true)}
            onDismiss={session.dismissSurpriseEvent}
          />
        )}

        {session.activeChallenge && (
          <ChallengeBanner
            challenge={session.activeChallenge}
            availableCount={session.availableChampions.length}
            disabled={session.anySpinning}
            onShuffle={session.handleShuffleChallenge}
            onDisable={session.handleToggleChallenge}
          />
        )}

        {session.warningMsg && (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-amber-500/45 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-200">
            <ShieldAlert className="w-4 h-4 shrink-0 text-amber-400" />
            <span>{session.warningMsg}</span>
          </div>
        )}

        {/* Stage: Solo focus OR 3-slot live grid with dynamic placeholders */}
        {focusedSlot ? (
          <section className="relative flex flex-col items-center gap-4 py-2">
            <div className="relative z-10 w-full max-w-[440px] flex items-center justify-between">
              <button
                type="button"
                onClick={session.handleResetFocus}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 bg-[#0A101D]/90 text-xs font-semibold text-[#D6D0C4] hover:text-white hover:border-[#C8AA6E]/50 transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Voltar para a sala</span>
              </button>
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#8E897E]">
                Modo Foco ·{" "}
                <strong
                  style={{ color: getSlotTheme(focusedSlot.index).accentHex }}
                >
                  {focusedSlot.playerName}
                </strong>
              </span>
            </div>

            <div className="relative z-10 w-full max-w-[440px]">
              <PlayerRouletteCard
                player={toSlotPlayer(
                  focusedSlot.slotId,
                  focusedSlot.playerName || `Jogador ${focusedSlot.index + 1}`,
                  focusedSlot.index
                )}
                playerIndex={focusedSlot.index}
                champion={session.revealedChamps[focusedSlot.slotId] ?? null}
                history={focusedSlot.history}
                rerollsLeft={focusedSlot.rerollsLeft}
                spinJob={session.spinJobs[focusedSlot.slotId] ?? null}
                isSpinning={Boolean(session.spinning[focusedSlot.slotId])}
                canRoll={session.availableChampions.length > 0}
                onSpinComplete={session.handleSpinComplete}
                onRollSolo={session.handleRollSolo}
                onReroll={session.handleReroll}
                onPreviewSplash={(player, champion) =>
                  session.setSplashPreview({ player, champion })
                }
                onOpenRandomBuild={
                  session.lockedBuilds[focusedSlot.slotId]
                    ? (player, champion) =>
                        setBuildPreview({ player, champion })
                    : undefined
                }
              />
            </div>
          </section>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
            {room.slots.map((slot) =>
              slot.isOccupied && slot.playerName ? (
                <PlayerRouletteCard
                  key={slot.slotId}
                  player={toSlotPlayer(slot.slotId, slot.playerName, slot.index)}
                  playerIndex={slot.index}
                  champion={session.revealedChamps[slot.slotId] ?? null}
                  history={slot.history}
                  rerollsLeft={slot.rerollsLeft}
                  spinJob={session.spinJobs[slot.slotId] ?? null}
                  isSpinning={Boolean(session.spinning[slot.slotId])}
                  canRoll={session.availableChampions.length > 0}
                  onSpinComplete={session.handleSpinComplete}
                  onRollSolo={session.handleRollSolo}
                  onReroll={session.handleReroll}
                  onPreviewSplash={(player, champion) =>
                    session.setSplashPreview({ player, champion })
                  }
                  onOpenRandomBuild={
                    session.lockedBuilds[slot.slotId]
                      ? (player, champion) =>
                          setBuildPreview({ player, champion })
                      : undefined
                  }
                />
              ) : (
                <EmptySlotCard
                  key={slot.slotId}
                  slotIndex={slot.index}
                  roomCode={room.code}
                  onCopyInvite={session.handleCopyInvite}
                  onSimulateJoin={
                    session.isMockMode
                      ? () => session.handleSimulatePlayerJoin(slot.index)
                      : undefined
                  }
                />
              )
            )}
          </section>
        )}

        <ActiveBanlistBar
          excludedClasses={excludedClasses}
          excludedChampionIds={excludedChampionIds}
          onEdit={() => session.setDrawerOpen(true)}
        />
      </main>

      <FilterDrawer
        open={session.drawerOpen}
        onClose={() => session.setDrawerOpen(false)}
        champions={session.champions}
        excludedClasses={excludedClasses}
        excludedChampionIds={excludedChampionIds}
        activeChallenge={session.activeChallenge}
        availableCount={session.availableChampions.length}
        onToggleClass={session.handleToggleClass}
        onToggleChampion={session.handleToggleChampion}
        onClearAll={session.handleClearFilters}
        onImportList={session.updateFilters}
      />

      <SurpriseEventModal
        eventId={session.activeSurpriseEvent}
        open={session.showSurpriseModal}
        onClose={() => session.setShowSurpriseModal(false)}
        playerBuilds={session.surprisePlayerBuilds}
        chairChampions={session.chairChampions}
        chairClaims={session.chairClaims}
        mySlotId={session.mySlotId}
        dictatorSlotId={session.dictatorSlotId}
        onClaimChair={session.handleClaimChair}
        onAssignDictator={session.handleAssignDictator}
      />

      {buildPreview && session.lockedBuilds[buildPreview.player.id] && (
        <RandomBuildModal
          playerName={buildPreview.player.name}
          playerAccentHex={buildPreview.player.accentHex}
          champion={buildPreview.champion}
          build={session.lockedBuilds[buildPreview.player.id]}
          eventTitle="Build Forçada"
          onClose={() => setBuildPreview(null)}
        />
      )}

      {session.splashPreview && (
        <SplashPreviewModal
          playerName={session.splashPreview.player.name}
          playerAccentHex={session.splashPreview.player.accentHex}
          champion={session.splashPreview.champion}
          onClose={() => session.setSplashPreview(null)}
        />
      )}

      {session.needsNickname && (
        <PublicNicknameModal
          initialValue={session.myNickname}
          onConfirm={session.handleConfirmNickname}
        />
      )}
    </div>
  );
}
