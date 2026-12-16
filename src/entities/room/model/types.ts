import type { Champion, ChampionClass } from "@/entities/champion";
import type { PlayerId } from "@/entities/player";

export type StorageMode = "cloud" | "local";

export interface BanlistData {
  excludedClasses: ChampionClass[];
  excludedChampionIds: string[];
}

export interface LiveSpinEvent {
  eventId: string;
  senderId: string;
  type: "all" | "solo";
  playerId?: PlayerId;
  winners: Partial<Record<PlayerId, Champion>>;
}

export interface LiveRoomState {
  updatedAt: number;
  senderId: string;
  currentChamps: Record<PlayerId, Champion | null>;
  history: Record<PlayerId, Champion[]>;
  rerolls: Record<PlayerId, number>;
  focusedPlayerId: PlayerId | null;
  activeChallengeId?: string | null;
  lastSpinEvent?: LiveSpinEvent | null;
  matchesUpdatedAt?: number;
  filtersUpdatedAt?: number;
}
