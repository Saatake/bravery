import type { Champion, ChampionClass } from "@/entities/champion";

export interface ArenaChallenge {
  id: string;
  title: string;
  description: string;
  /** Returns true if the champion is ALLOWED under this challenge */
  allows: (champ: Champion) => boolean;
  /** Optional classes that are completely locked out by this challenge */
  lockedOutClasses?: ChampionClass[];
}
