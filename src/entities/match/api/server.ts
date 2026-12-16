import { redisGet, redisSet } from "@/shared/api/redis";
import { MatchRecord } from "../model/types";

const MATCHES_KEY = "lol-arena:matches:v1";

export async function getCloudMatches(): Promise<MatchRecord[]> {
  const data = await redisGet<MatchRecord[]>(MATCHES_KEY);
  return Array.isArray(data) ? data : [];
}

export async function saveCloudMatches(matches: MatchRecord[]): Promise<void> {
  await redisSet(MATCHES_KEY, matches.slice(0, 150));
}
