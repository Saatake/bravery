import { Champion, ChampionClass } from "./champions";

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

export interface BanlistData {
  excludedClasses: ChampionClass[];
  excludedChampionIds: string[];
}

export type PlayerId = "kim" | "edinho" | "joao";

export interface LiveSpinEvent {
  eventId: string;
  senderId: string;
  type: "all" | "solo";
  playerId?: PlayerId;
  winners: Partial<Record<PlayerId, Champion>>;
}

export interface LiveRoomState {
  updatedAt: number;
  senderId: string;
  currentChamps: Record<PlayerId, Champion | null>;
  history: Record<PlayerId, Champion[]>;
  rerolls: Record<PlayerId, number>;
  focusedPlayerId: PlayerId | null;
  activeChallengeId?: string | null;
  lastSpinEvent?: LiveSpinEvent | null;
  matchesUpdatedAt?: number;
  filtersUpdatedAt?: number;
}

const MATCHES_KEY = "lol-arena:matches:v1";
const FILTERS_KEY = "lol-arena:filters:v1";
const ROOM_STATE_KEY = "lol-arena:room-state:v1";

function getRedisConfig(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    process.env.ARENADB_KV_REST_API_URL ||
    Object.entries(process.env).find(
      ([k, v]) =>
        (k.endsWith("_KV_REST_API_URL") || k.endsWith("_REDIS_REST_URL")) && v
    )?.[1] ||
    "";

  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    process.env.ARENADB_KV_REST_API_TOKEN ||
    Object.entries(process.env).find(
      ([k, v]) =>
        (k.endsWith("_KV_REST_API_TOKEN") ||
          k.endsWith("_REDIS_REST_TOKEN")) &&
        !k.endsWith("_READ_ONLY_TOKEN") &&
        v
    )?.[1] ||
    "";

  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

export function isCloudStorageEnabled(): boolean {
  return getRedisConfig() !== null;
}

async function redisGet<T>(key: string): Promise<T | null> {
  const cfg = getRedisConfig();
  if (!cfg) return null;

  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["GET", key]),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Redis GET falhou (${res.status})`);
  }

  const data = (await res.json()) as { result: string | null };
  if (!data.result) return null;

  let parsed: unknown = JSON.parse(data.result);
  // Handle any previously double-stringified value safely
  if (typeof parsed === "string") {
    parsed = JSON.parse(parsed);
  }
  return parsed as T;
}

async function redisSet<T>(key: string, value: T): Promise<void> {
  const cfg = getRedisConfig();
  if (!cfg) return;

  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["SET", key, JSON.stringify(value)]),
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
  await redisSet(MATCHES_KEY, matches.slice(0, 150));
}

export async function getCloudFilters(): Promise<BanlistData | null> {
  return redisGet<BanlistData>(FILTERS_KEY);
}

export async function saveCloudFilters(filters: BanlistData): Promise<void> {
  await redisSet(FILTERS_KEY, filters);
}

export async function getCloudRoomState(): Promise<LiveRoomState | null> {
  return redisGet<LiveRoomState>(ROOM_STATE_KEY);
}

export async function saveCloudRoomState(state: LiveRoomState): Promise<void> {
  await redisSet(ROOM_STATE_KEY, state);
}
