import { Champion, ChampionClass } from "@/entities/champion";

export interface SessionSlotDto {
  index: number;
  slotId: string;
  playerName: string | null;
  isOccupied: boolean;
  isFixed: boolean;
  isConnected?: boolean;
  currentChampion: Champion | null;
  history: Champion[];
  rerollsLeft: number;
}

export type SurpriseEventId =
  | "stat-anvils-only"
  | "musical-chairs"
  | "forced-build"
  | "dictator";

export interface SessionSpinEventDto {
  eventId: string;
  triggeredBy: string;
  type: "all" | "solo";
  slotId?: string | null;
  winners: Record<string, Champion>;
  surpriseEvent?: SurpriseEventId | null;
}

export interface ChairClaimDto {
  slotId: string;
  playerName: string;
  slotIndex: number;
}

export interface SessionRoomDto {
  code: string;
  mode: "public" | "private";
  hasMatchHistory: boolean;
  updatedAt: number;
  slots: SessionSlotDto[];
  filters: {
    excludedClasses: ChampionClass[];
    excludedChampionIds: string[];
  };
  focusedSlotId: string | null;
  activeChallengeId: string | null;
  activeSurpriseEvent?: SurpriseEventId | null;
  surpriseEventSeed?: string | null;
  dictatorSlotId?: string | null;
  chairChampions?: Champion[];
  chairClaims?: Record<string, ChairClaimDto>;
  lastSpinEvent: SessionSpinEventDto | null;
}

export interface CreateSessionResponse {
  code: string;
  suggestedPlayerName: string;
  room: SessionRoomDto;
}
