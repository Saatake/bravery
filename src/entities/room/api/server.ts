import { redisGet, redisSet } from "@/shared/api/redis";
import { BanlistData, LiveRoomState } from "../model/types";

const FILTERS_KEY = "lol-arena:filters:v1";
const ROOM_STATE_KEY = "lol-arena:room-state:v1";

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
