import { ChampionClass } from "./champions";

export type MatchOutcome = "first" | "top4" | "loss";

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

export interface BanlistData {
  excludedClasses: ChampionClass[];
  excludedChampionIds: string[];
}

const MATCHES_KEY = "lol-arena:matches:v1";
const FILTERS_KEY = "lol-arena:filters:v1";

function getRedisConfig(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";

  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

export function isCloudStorageEnabled(): boolean {
  return getRedisConfig() !== null;
}

async function redisGet<T>(key: string): Promise<T | null> {
  const cfg = getRedisConfig();
  if (!cfg) return null;

  const res = await fetch(`${cfg.url}/get/${encodeURIComponent(key)}`, {
    headers: { Authorization: `Bearer ${cfg.token}` },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Redis GET falhou (${res.status})`);
  }

  const data = (await res.json()) as { result: string | null };
  if (!data.result) return null;
  return JSON.parse(data.result) as T;
}

async function redisSet<T>(key: string, value: T): Promise<void> {
  const cfg = getRedisConfig();
  if (!cfg) return;

  const res = await fetch(`${cfg.url}/set/${encodeURIComponent(key)}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(JSON.stringify(value)),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Redis SET falhou (${res.status})`);
  }
}

export async function getCloudMatches(): Promise<MatchRecord[]> {
  const data = await redisGet<MatchRecord[]>(MATCHES_KEY);
  return Array.isArray(data) ? data : [];
}

export async function saveCloudMatches(matches: MatchRecord[]): Promise<void> {
  // Keep latest 150 matches
  await redisSet(MATCHES_KEY, matches.slice(0, 150));
}

export async function getCloudFilters(): Promise<BanlistData | null> {
  return redisGet<BanlistData>(FILTERS_KEY);
}

export async function saveCloudFilters(filters: BanlistData): Promise<void> {
  await redisSet(FILTERS_KEY, filters);
}
