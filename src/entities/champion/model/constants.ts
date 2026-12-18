import { Champion, ChampionClass } from "./types";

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
  { id: "Enchanter", label: "Sup. Mago", shortLabel: "Sup. Mago" },
];

export const CLASS_LABEL_MAP: Record<ChampionClass, string> = {
  Fighter: "Lutador",
  Tank: "Tanque",
  Mage: "Mago",
  Assassin: "Assassino",
  Marksman: "Atirador",
  Support: "Suporte",
  Enchanter: "Sup. Mago",
};

// Verifica se um campeao pertence a classe filtrada.
// "Enchanter" representa suportes magos/encantadores, preservando suportes tanque, Pyke e Senna.
export function championMatchesFilterClass(
  champ: Pick<Champion, "tags">,
  cls: ChampionClass
): boolean {
  if (cls === "Enchanter") {
    return (
      champ.tags.includes("Support") &&
      !champ.tags.includes("Tank") &&
      !champ.tags.includes("Fighter") &&
      !champ.tags.includes("Assassin") &&
      !champ.tags.includes("Marksman")
    );
  }
  return champ.tags.includes(cls);
}
