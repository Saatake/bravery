import { Champion } from "@/entities/champion";
import { ArenaItem, GeneratedArenaBuild } from "../model/types";

const AP_CHAMPION_IDS = new Set([
  "Akali",
  "Aurora",
  "Azir",
  "Diana",
  "Ekko",
  "Elise",
  "Evelynn",
  "Fizz",
  "Gwen",
  "Kassadin",
  "Katarina",
  "Kayle",
  "Kennen",
  "Leblanc",
  "Lillia",
  "Mordekaiser",
  "Nidalee",
  "Rumble",
  "Singed",
  "Swain",
  "Sylas",
  "Teemo",
  "Vladimir",
]);

const ENCHANTER_IDS = new Set([
  "Janna",
  "Karma",
  "Lulu",
  "Milio",
  "Nami",
  "Renata",
  "Senna",
  "Seraphine",
  "Sona",
  "Soraka",
  "Yuumi",
  "Zilean",
]);

type BuildProfile =
  | "tank"
  | "mage"
  | "marksman"
  | "fighter"
  | "assassin-ad"
  | "enchanter";

const PROFILE_LABELS: Record<BuildProfile, string> = {
  tank: "Build Tanque",
  mage: "Build Mago / AP",
  marksman: "Build Atirador",
  fighter: "Build Lutador",
  "assassin-ad": "Build Assassino AD",
  enchanter: "Build Suporte",
};

function detectBuildProfile(champion: Champion): BuildProfile {
  if (ENCHANTER_IDS.has(champion.id)) return "enchanter";
  if (AP_CHAMPION_IDS.has(champion.id)) return "mage";

  const primary = champion.tags[0];
  if (primary === "Tank") return "tank";
  if (primary === "Mage") return "mage";
  if (primary === "Marksman") return "marksman";
  if (primary === "Assassin") return "assassin-ad";
  if (primary === "Support") {
    return champion.tags.includes("Tank") ? "tank" : "enchanter";
  }
  return "fighter";
}

function createSeededRandom(seed?: string): () => number {
  if (!seed) return Math.random;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function itemMatchesProfile(item: ArenaItem, profile: BuildProfile): boolean {
  const tags = new Set(item.tags);
  switch (profile) {
    case "tank":
      return (
        tags.has("Armor") ||
        tags.has("SpellBlock") ||
        (tags.has("Health") && !tags.has("SpellDamage") && !tags.has("CriticalStrike"))
      );
    case "mage":
      return tags.has("SpellDamage");
    case "marksman":
      return (
        tags.has("CriticalStrike") ||
        tags.has("AttackSpeed") ||
        (tags.has("Damage") && !tags.has("Health"))
      );
    case "assassin-ad":
      return (
        tags.has("ArmorPenetration") ||
        (tags.has("Damage") &&
          !tags.has("CriticalStrike") &&
          !tags.has("SpellDamage"))
      );
    case "enchanter":
      return (
        tags.has("ManaRegen") ||
        tags.has("HealthRegen") ||
        (tags.has("SpellDamage") && tags.has("AbilityHaste"))
      );
    case "fighter":
    default:
      return (
        (tags.has("Damage") &&
          (tags.has("Health") ||
            tags.has("LifeSteal") ||
            tags.has("Armor") ||
            tags.has("SpellBlock") ||
            tags.has("AttackSpeed") ||
            tags.has("AbilityHaste"))) ||
        tags.has("LifeSteal")
      );
  }
}

function bootMatchesProfile(boot: ArenaItem, profile: BuildProfile): boolean {
  const tags = new Set(boot.tags);
  switch (profile) {
    case "tank":
      return tags.has("Armor") || tags.has("SpellBlock") || tags.has("NonbootsMovement");
    case "mage":
      return tags.has("MagicPenetration") || tags.has("AbilityHaste");
    case "marksman":
      return tags.has("AttackSpeed") || tags.has("NonbootsMovement");
    case "enchanter":
      return tags.has("AbilityHaste") || tags.has("NonbootsMovement");
    case "assassin-ad":
      return tags.has("AbilityHaste") || tags.has("NonbootsMovement") || tags.has("Armor");
    case "fighter":
    default:
      return tags.has("Armor") || tags.has("SpellBlock") || tags.has("AbilityHaste");
  }
}

function getInvertedProfile(profile: BuildProfile): BuildProfile {
  // Tank / Fighter -> Full AP or Full AD Damage; Squishies (Mage, ADC, Assassin, Enchanter) -> Full Tank!
  if (profile === "tank") return "mage";
  if (profile === "fighter") return "assassin-ad";
  return "tank";
}

const INVERTED_PROFILE_LABELS: Record<BuildProfile, string> = {
  tank: "Troca: Full Tanque",
  mage: "Troca: Full AP",
  marksman: "Troca: Full Crítico",
  fighter: "Troca: Full Dano",
  "assassin-ad": "Troca: Full Letalidade",
  enchanter: "Troca: Full Suporte",
};

export function generateCoherentArenaBuild(
  champion: Champion,
  catalog: ArenaItem[],
  mode: "coherent" | "inverted" = "coherent",
  seed?: string
): GeneratedArenaBuild {
  const rand = createSeededRandom(seed);
  const baseProfile = detectBuildProfile(champion);
  const profile =
    mode === "inverted" ? getInvertedProfile(baseProfile) : baseProfile;
  const allBoots = catalog.filter((i) => i.isBoot);
  const allLegendaries = catalog.filter((i) => !i.isBoot);

  const matchingBoots = allBoots.filter((b) => bootMatchesProfile(b, profile));
  const bootPool = matchingBoots.length > 0 ? matchingBoots : allBoots;
  const boot =
    bootPool.length > 0 ? bootPool[Math.floor(rand() * bootPool.length)] : null;

  const matchingItems = allLegendaries.filter((i) =>
    itemMatchesProfile(i, profile)
  );
  const primaryShuffled = shuffle(matchingItems, rand);
  const fallbackShuffled = shuffle(allLegendaries, rand);

  const picked: ArenaItem[] = [];
  const seenNames = new Set<string>();

  for (const item of [...primaryShuffled, ...fallbackShuffled]) {
    if (picked.length >= 5) break;
    if (seenNames.has(item.name)) continue;
    seenNames.add(item.name);
    picked.push(item);
  }

  return {
    profileLabel:
      mode === "inverted"
        ? INVERTED_PROFILE_LABELS[profile]
        : PROFILE_LABELS[profile],
    boot,
    items: picked,
  };
}
