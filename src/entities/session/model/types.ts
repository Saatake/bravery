import { Champion, ChampionClass } from "@/entities/champion";

export interface SessionSlotDto {
  index: number;
  slotId: string;
  playerName: string | null;
  isOccupied: boolean;
  isFixed: boolean;
  currentChampion: Champion | null;
  history: Champion[];
  rerollsLeft: number;
}

export interface SessionSpinEventDto {
  eventId: string;
  triggeredBy: string;
  type: "all" | "solo";
  slotId?: string | null;
  winners: Record<string, Champion>;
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
  lastSpinEvent: SessionSpinEventDto | null;
}

export interface CreateSessionResponse {
  code: string;
  suggestedPlayerName: string;
  room: SessionRoomDto;
}
