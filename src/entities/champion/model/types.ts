export type ChampionClass =
  | "Fighter"
  | "Tank"
  | "Mage"
  | "Assassin"
  | "Marksman"
  | "Support"
  | "Enchanter";

export interface Champion {
  id: string;
  key: string;
  name: string;
  title: string;
  tags: ChampionClass[];
  attackrange?: number;
  attackRange?: number;
  partype: string;
  icon: string;
  loading: string;
  splash: string;
}
