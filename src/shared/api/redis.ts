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

export async function redisGet<T>(key: string): Promise<T | null> {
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

export async function redisSet<T>(key: string, value: T): Promise<void> {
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
