import type { ChampionClass } from "@/entities/champion";

export type MatchOutcome =
  | "first"
  | "second"
  | "third"
  | "fourth"
  | "top4"
  | "loss";

export interface MatchChampionPick {
  id: string;
  name: string;
  icon: string;
  tags: ChampionClass[];
}

export interface MatchRecord {
  id: string;
  createdAt: string;
  outcome: MatchOutcome;
  note?: string;
  picks: {
    kim: MatchChampionPick;
    edinho: MatchChampionPick;
    joao: MatchChampionPick;
  };
}
