export type ChampionClass =
  | "Fighter"
  | "Tank"
  | "Mage"
  | "Assassin"
  | "Marksman"
  | "Support";

export interface Champion {
  id: string;
  key: string;
  name: string;
  title: string;
  tags: ChampionClass[];
  attackrange: number;
  partype: string;
  icon: string;
  loading: string;
  splash: string;
}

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

/** Generates the official OP.GG Arena build page URL in pt_BR for a champion */
export function getOpggArenaUrl(championId: string): string {
  const slug =
    championId === "MonkeyKing" ? "wukong" : championId.toLowerCase();
  return `https://www.op.gg/modes/arena/${slug}/build?hl=pt_BR`;
}

export interface ArenaChallenge {
  id: string;
  title: string;
  description: string;
  /** Returns true if the champion is ALLOWED under this challenge */
  allows: (champ: Champion) => boolean;
  /** Optional classes that are completely locked out by this challenge */
  lockedOutClasses?: ChampionClass[];
}

export const ARENA_CHALLENGES: ArenaChallenge[] = [
  {
    id: "melee-only",
    title: "Só Corpo a Corpo",
    description: "Apenas campeões melee (alcance curto). Todos os ranged estão travados!",
    allows: (c) => c.attackrange <= 325,
  },
  {
    id: "ranged-only",
    title: "Só à Distância",
    description: "Apenas campeões ranged (longo alcance). Todos os melee estão travados!",
    allows: (c) => c.attackrange > 325,
  },
  {
    id: "no-mana",
    title: "Zero Mana",
    description: "Apenas campeões que NÃO usam Mana (Energia, Fúria, Vida, Sem recurso...).",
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
    description: "Magos e Atiradores travados — só porradaria e utilidade!",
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

interface DDragonChampionRaw {
  id: string;
  key: string;
  name: string;
  title: string;
  tags: ChampionClass[];
  partype?: string;
  stats?: {
    attackrange?: number;
  };
}

interface DDragonResponse {
  data: Record<string, DDragonChampionRaw>;
}

export async function fetchChampionsFromRiot(): Promise<{
  version: string;
  champions: Champion[];
}> {
  const versionsRes = await fetch(
    "https://ddragon.leagueoflegends.com/api/versions.json",
    { next: { revalidate: 3600 } }
  );

  if (!versionsRes.ok) {
    throw new Error("Falha ao buscar versão do Data Dragon da Riot");
  }

  const versions = (await versionsRes.json()) as string[];
  const version = versions[0];

  const champsRes = await fetch(
    `https://ddragon.leagueoflegends.com/cdn/${version}/data/pt_BR/champion.json`,
    { next: { revalidate: 3600 } }
  );

  if (!champsRes.ok) {
    throw new Error("Falha ao buscar lista de campeões da Riot");
  }

  const json = (await champsRes.json()) as DDragonResponse;

  const champions: Champion[] = Object.values(json.data)
    .map((c) => ({
      id: c.id,
      key: c.key,
      name: c.name,
      title: c.title,
      tags: c.tags,
      attackrange: c.stats?.attackrange ?? 150,
      partype: c.partype ?? "Mana",
      icon: `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${c.id}.png`,
      loading: `https://ddragon.leagueoflegends.com/cdn/img/champion/loading/${c.id}_0.jpg`,
      splash: `https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${c.id}_0.jpg`,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  return { version, champions };
}
