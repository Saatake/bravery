"use client";

import { useState } from "react";
import { Loader2, ShieldAlert, UserCheck } from "lucide-react";
import { Champion, SplashPreviewModal } from "@/entities/champion";
import { PLAYERS, PlayerConfig } from "@/entities/player";
import { LoginGate, WhoAreYouModal } from "@/features/auth";
import { RandomBuildModal } from "@/features/build-generator";
import {
  ActiveModifiersBar,
  SurpriseEventModal,
} from "@/features/challenge-mode";
import { ActiveBanlistBar, FilterDrawer } from "@/features/champion-filters";
import { MatchRecorderBar } from "@/features/record-match";
import { CommandBar } from "@/features/roulette";
import { ArenaHeader } from "@/widgets/arena-header";
import { ArenaStage } from "@/widgets/arena-stage";
import { MatchHistorySection } from "@/widgets/match-history";
import { RoomGuideBanner } from "@/shared/ui/RoomGuideBanner";
import { useArenaRoom } from "../model/useArenaRoom";

export function ArenaPage() {
  const room = useArenaRoom();
  const [buildTarget, setBuildTarget] = useState<{
    player: PlayerConfig;
    champion: Champion;
  } | null>(null);

  const myPlayer = room.myPlayerId
    ? PLAYERS.find((p) => p.id === room.myPlayerId) ?? null
    : null;

  if (room.authStatus === "checking") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-[#C8AA6E]">
          <Loader2 className="w-8 h-8 animate-spin" />
          <p className="font-[family-name:var(--font-cinzel)] text-sm tracking-widest uppercase">
            Carregando Bravery...
          </p>
        </div>
      </div>
    );
  }

  if (room.authStatus === "unauthenticated") {
    return <LoginGate onSuccess={room.handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <ArenaHeader
        storageMode={room.storageMode}
        activeChallenge={room.activeChallenge}
        anySpinning={room.anySpinning}
        totalExcludedFilters={room.totalExcludedFilters}
        availableCount={room.availableChampions.length}
        soundOn={room.soundOn}
        onResetFocus={() => room.setFocusedPlayerId(null)}
        onToggleChallenge={room.handleToggleChallengeMode}
        onOpenFilters={() => room.setDrawerOpen(true)}
        onToggleSound={room.handleToggleSound}
        onNewMatch={room.handleNewMatch}
        onLogout={room.handleLogout}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
        {room.loadingChamps && (
          <div className="flex items-center justify-center py-20 gap-3 text-[#C8AA6E]">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span className="text-sm font-medium">
              Buscando campeões atualizados da Riot...
            </span>
          </div>
        )}

        {room.loadError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-center text-sm text-rose-200">
            {room.loadError}
          </div>
        )}

        {!room.loadingChamps && !room.loadError && (
          <>
            {(myPlayer || room.isSpectator) && (
              <div className="flex items-center justify-end -mb-3">
                <button
                  type="button"
                  onClick={room.handleSwitchIdentity}
                  className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#0A101D]/85 px-3 py-1 text-[11px] font-medium text-[#A09B8C] hover:border-[#C8AA6E]/45 hover:text-[#F0E6D2] transition cursor-pointer"
                >
                  <UserCheck
                    className="w-3.5 h-3.5"
                    style={{
                      color: myPlayer ? myPlayer.accentHex : "#8E897E",
                    }}
                  />
                  <span>
                    {myPlayer ? (
                      <>
                        Você:{" "}
                        <strong style={{ color: myPlayer.accentHex }}>
                          {myPlayer.name}
                        </strong>
                      </>
                    ) : (
                      "Espectador"
                    )}
                  </span>
                  <span className="text-[#5B5A56]">·</span>
                  <span className="underline underline-offset-2">Trocar</span>
                </button>
              </div>
            )}

            <CommandBar
              anySpinning={room.anySpinning}
              spinning={room.spinning}
              availableCount={room.availableChampions.length}
              focusedPlayerId={room.focusedPlayerId}
              onRollAll={room.handleRollAll}
              onRollSolo={room.handleRollSolo}
            />

            <ActiveModifiersBar
              challenge={room.activeChallenge}
              availableCount={room.availableChampions.length}
              surpriseEvent={
                room.activeSurpriseEvent && room.showSurpriseBanner
                  ? room.activeSurpriseEvent
                  : null
              }
              disabled={room.anySpinning}
              onShuffleChallenge={room.handleShuffleChallenge}
              onDisableChallenge={room.handleToggleChallengeMode}
              onReopenSurprise={() => room.setShowSurpriseModal(true)}
              onDismissSurprise={room.dismissSurpriseEvent}
            />

            {room.warningMsg && (
              <div className="flex items-center justify-center gap-2 rounded-xl border border-amber-500/45 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-200">
                <ShieldAlert className="w-4 h-4 shrink-0 text-amber-400" />
                <span>{room.warningMsg}</span>
              </div>
            )}

            <ArenaStage
              focusedPlayerId={room.focusedPlayerId}
              currentChamps={room.currentChamps}
              history={room.history}
              rerolls={room.rerolls}
              spinJobs={room.spinJobs}
              spinning={room.spinning}
              canRoll={room.availableChampions.length > 0}
              lockedBuilds={room.lockedBuilds}
              onExitFocus={() => room.setFocusedPlayerId(null)}
              onSpinComplete={room.handleSpinComplete}
              onRollSolo={room.handleRollSolo}
              onReroll={room.handleReroll}
              onPreviewSplash={(player, champion) =>
                room.setSplashPreview({ player, champion })
              }
              onOpenRandomBuild={(player, champion) =>
                setBuildTarget({ player, champion })
              }
            />

            {room.allThreePicked && !room.anySpinning && (
              <MatchRecorderBar
                currentChamps={room.currentChamps}
                alreadyRecorded={room.alreadyRecordedThisCombo}
                matchNote={room.matchNote}
                savingMatch={room.savingMatch}
                onNoteChange={room.setMatchNote}
                onRecord={room.handleRecordMatch}
                onRollNext={room.handleRollAll}
              />
            )}

            <ActiveBanlistBar
              excludedClasses={room.excludedClasses}
              excludedChampionIds={room.excludedChampionIds}
              onEdit={() => room.setDrawerOpen(true)}
            />

            <MatchHistorySection
              matches={room.matches}
              storageMode={room.storageMode}
              onDeleteMatch={room.handleDeleteMatch}
              onClearAll={room.handleClearAllMatches}
            />
          </>
        )}
      </main>

      <FilterDrawer
        open={room.drawerOpen}
        onClose={() => room.setDrawerOpen(false)}
        champions={room.champions}
        excludedClasses={room.excludedClasses}
        excludedChampionIds={room.excludedChampionIds}
        activeChallenge={room.activeChallenge}
        availableCount={room.availableChampions.length}
        onToggleClass={room.handleToggleClass}
        onToggleChampion={room.handleToggleChampion}
        onClearAll={room.handleClearFilters}
        onImportList={room.handleImportFilters}
      />

      {room.splashPreview && (
        <SplashPreviewModal
          playerName={room.splashPreview.player.name}
          playerAccentHex={room.splashPreview.player.accentHex}
          champion={room.splashPreview.champion}
          onClose={() => room.setSplashPreview(null)}
        />
      )}

      {buildTarget && room.lockedBuilds[buildTarget.player.id] && (
        <RandomBuildModal
          playerName={buildTarget.player.name}
          playerAccentHex={buildTarget.player.accentHex}
          champion={buildTarget.champion}
          build={room.lockedBuilds[buildTarget.player.id]!}
          eventTitle="Build Forçada"
          onClose={() => setBuildTarget(null)}
        />
      )}

      <SurpriseEventModal
        eventId={room.activeSurpriseEvent}
        open={room.showSurpriseModal}
        onClose={() => room.setShowSurpriseModal(false)}
        playerBuilds={room.surprisePlayerBuilds}
        chairChampions={room.chairChampions}
        chairClaims={room.chairClaims}
        mySlotId={room.myPlayerId}
        dictatorSlotId={room.dictatorSlotId}
        onClaimChair={room.handleClaimChair}
        onAssignDictator={room.handleAssignDictator}
      />

      {!room.loadingChamps &&
        !room.loadError &&
        !room.myPlayerId &&
        !room.isSpectator && (
          <WhoAreYouModal
            connectedSlots={room.connectedSlots}
            claiming={room.claimingIdentity}
            errorMsg={room.identityError}
            onClaim={room.handleClaimIdentity}
            onSpectate={() => room.setIsSpectator(true)}
          />
        )}

      <RoomGuideBanner
        blocked={
          room.loadingChamps ||
          Boolean(room.loadError) ||
          (!room.myPlayerId && !room.isSpectator)
        }
      />
    </div>
  );
}
