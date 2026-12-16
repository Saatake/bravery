import { ChampionClass } from "./types";

export const CHAMPION_CLASSES: {
  id: ChampionClass;
  label: string;
  shortLabel: string;
}[] = [
  { id: "Fighter", label: "Lutador", shortLabel: "Lutador" },
  { id: "Tank", label: "Tanque", shortLabel: "Tanque" },
  { id: "Mage", label: "Mago", shortLabel: "Mago" },
  { id: "Assassin", label: "Assassino", shortLabel: "Assassino" },
  { id: "Marksman", label: "Atirador", shortLabel: "ADC" },
  { id: "Support", label: "Suporte", shortLabel: "Suporte" },
];

export const CLASS_LABEL_MAP: Record<ChampionClass, string> = {
  Fighter: "Lutador",
  Tank: "Tanque",
  Mage: "Mago",
  Assassin: "Assassino",
  Marksman: "Atirador",
  Support: "Suporte",
};
