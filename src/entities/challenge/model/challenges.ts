import { ArenaChallenge } from "./types";

// Letras do LoL com pelo menos 5 campeoes para garantir sorteio de trio e rerolls
export const CHALLENGE_LETTERS = [
  "A",
  "B",
  "C",
  "G",
  "J",
  "K",
  "L",
  "M",
  "N",
  "R",
  "S",
  "T",
  "V",
  "Z",
] as const;

function startsWithLetter(name: string, letter: string): boolean {
  const normalized = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return normalized.toUpperCase().startsWith(letter.toUpperCase());
}

function getAttackRange(c: { attackrange?: number; attackRange?: number }): number {
  return c.attackrange ?? c.attackRange ?? 150;
}

const GAMEPLAY_CHALLENGES: ArenaChallenge[] = [
  {
    id: "melee-only",
    title: "Só Corpo a Corpo",
    description:
      "Apenas campeões melee (alcance curto). Todos os ranged ficam travados.",
    allows: (c) => getAttackRange(c) <= 325,
  },
  {
    id: "ranged-only",
    title: "Só à Distância",
    description:
      "Apenas campeões ranged (longo alcance). Todos os melee ficam travados.",
    allows: (c) => getAttackRange(c) > 325,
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
];

const LETTER_CHALLENGES: ArenaChallenge[] = CHALLENGE_LETTERS.map((letter) => ({
  id: `letter-${letter.toLowerCase()}`,
  title: `Só Letra ${letter}`,
  description: `Apenas campeões cujo nome começa com a letra ${letter}.`,
  allows: (c) => startsWithLetter(c.name, letter),
}));

export const ARENA_CHALLENGES: ArenaChallenge[] = [
  ...GAMEPLAY_CHALLENGES,
  ...LETTER_CHALLENGES,
];

export function getChallengeById(
  id: string | null | undefined
): ArenaChallenge | null {
  if (!id) return null;
  return ARENA_CHALLENGES.find((c) => c.id === id) || null;
}

// Balanceia o sorteio: 35% chance de desafio de letra especifica e 65% de gameplay
export function pickRandomChallenge(excludeId?: string | null): ArenaChallenge {
  const useLetter = Math.random() < 0.35;
  const primaryPool = useLetter ? LETTER_CHALLENGES : GAMEPLAY_CHALLENGES;
  const filtered = excludeId
    ? primaryPool.filter((c) => c.id !== excludeId)
    : primaryPool;
  const pool = filtered.length > 0 ? filtered : ARENA_CHALLENGES;
  return pool[Math.floor(Math.random() * pool.length)];
}
