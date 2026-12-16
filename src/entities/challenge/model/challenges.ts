import { ArenaChallenge } from "./types";

export const ARENA_CHALLENGES: ArenaChallenge[] = [
  {
    id: "melee-only",
    title: "Só Corpo a Corpo",
    description:
      "Apenas campeões melee (alcance curto). Todos os ranged estão travados!",
    allows: (c) => c.attackrange <= 325,
  },
  {
    id: "ranged-only",
    title: "Só à Distância",
    description:
      "Apenas campeões ranged (longo alcance). Todos os melee estão travados!",
    allows: (c) => c.attackrange > 325,
  },
  {
    id: "no-mana",
    title: "Zero Mana",
    description:
      "Apenas campeões que NÃO usam Mana (Energia, Fúria, Vida, Sem recurso...).",
    allows: (c) => c.partype.toLowerCase() !== "mana",
  },
  {
    id: "tanks-only",
    title: "Muralha de Tanques",
    description: "Apenas campeões com classe Tanque liberados.",
    allows: (c) => c.tags.includes("Tank"),
    lockedOutClasses: ["Fighter", "Mage", "Assassin", "Marksman", "Support"],
  },
  {
    id: "mages-only",
    title: "Chuva de Magia",
    description: "Apenas campeões com classe Mago liberados.",
    allows: (c) => c.tags.includes("Mage"),
    lockedOutClasses: ["Fighter", "Tank", "Assassin", "Marksman", "Support"],
  },
  {
    id: "assassins-only",
    title: "Assassinos das Sombras",
    description: "Apenas campeões com classe Assassino liberados.",
    allows: (c) => c.tags.includes("Assassin"),
    lockedOutClasses: ["Fighter", "Tank", "Mage", "Marksman", "Support"],
  },
  {
    id: "fighters-only",
    title: "Briga de Rua",
    description: "Apenas campeões com classe Lutador liberados.",
    allows: (c) => c.tags.includes("Fighter"),
    lockedOutClasses: ["Tank", "Mage", "Assassin", "Marksman", "Support"],
  },
  {
    id: "marksmen-only",
    title: "Tiroteio Total",
    description: "Apenas campeões com classe Atirador liberados.",
    allows: (c) => c.tags.includes("Marksman"),
    lockedOutClasses: ["Fighter", "Tank", "Mage", "Assassin", "Support"],
  },
  {
    id: "supports-only",
    title: "Caos dos Suportes",
    description: "Apenas campeões com classe Suporte liberados.",
    allows: (c) => c.tags.includes("Support"),
    lockedOutClasses: ["Fighter", "Tank", "Mage", "Assassin", "Marksman"],
  },
  {
    id: "no-squishy-carries",
    title: "Proibido Mago & ADC",
    description:
      "Magos e Atiradores travados — só porradaria e utilidade!",
    allows: (c) => !c.tags.includes("Mage") && !c.tags.includes("Marksman"),
    lockedOutClasses: ["Mage", "Marksman"],
  },
  {
    id: "glass-cannon",
    title: "Zero Frontline",
    description: "Tanques e Lutadores travados — todo mundo papel!",
    allows: (c) => !c.tags.includes("Tank") && !c.tags.includes("Fighter"),
    lockedOutClasses: ["Tank", "Fighter"],
  },
  {
    id: "alpha-a-l",
    title: "Alfabeto: A até L",
    description: "Apenas campeões cujo nome começa entre A e L.",
    allows: (c) => /^[a-l]/i.test(c.name.normalize("NFD")),
  },
  {
    id: "alpha-m-z",
    title: "Alfabeto: M até Z",
    description: "Apenas campeões cujo nome começa entre M e Z.",
    allows: (c) => /^[m-z]/i.test(c.name.normalize("NFD")),
  },
];

export function getChallengeById(
  id: string | null | undefined
): ArenaChallenge | null {
  if (!id) return null;
  return ARENA_CHALLENGES.find((c) => c.id === id) || null;
}

export function pickRandomChallenge(excludeId?: string | null): ArenaChallenge {
  const pool = excludeId
    ? ARENA_CHALLENGES.filter((c) => c.id !== excludeId)
    : ARENA_CHALLENGES;
  return pool[Math.floor(Math.random() * pool.length)];
}
