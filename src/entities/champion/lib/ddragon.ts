export const DDRAGON_ORIGIN = "https://ddragon.leagueoflegends.com";

export const DDRAGON_IMAGE_PATH_RE =
  /^\/cdn\/(?:[0-9]+\.[0-9]+\.[0-9]+\/img\/(?:champion\/[A-Za-z0-9_]+|item\/[0-9]+)\.png|img\/champion\/(?:loading|splash)\/[A-Za-z0-9_]+_0\.jpg)$/;

export function buildDdragonProxyUrl(path: string): string {
  return `/api/ddragon-img?path=${encodeURIComponent(path)}`;
}

/**
 * Ensures any direct Data Dragon image URL (including ones previously stored in Redis/localStorage)
 * is routed through our cached same-origin proxy endpoint.
 */
export function resolveChampionImageUrl(url: string): string {
  if (url.startsWith(`${DDRAGON_ORIGIN}/cdn/`)) {
    const path = url.slice(DDRAGON_ORIGIN.length);
    if (DDRAGON_IMAGE_PATH_RE.test(path)) {
      return buildDdragonProxyUrl(path);
    }
  }
  return url;
}
