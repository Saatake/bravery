import { Champion } from "@/entities/champion";

export function buildRouletteStrip(
  pool: Champion[],
  winner: Champion,
  stripLength = 32,
  targetIndex = 28
): Champion[] {
  const strip: Champion[] = [];
  const fillerPool = pool.length > 1 ? pool : [winner];

  for (let i = 0; i < stripLength; i++) {
    if (i === targetIndex) {
      strip.push(winner);
    } else {
      let pick = fillerPool[Math.floor(Math.random() * fillerPool.length)];
      if (
        fillerPool.length > 1 &&
        (i === targetIndex - 1 || i === targetIndex + 1) &&
        pick.id === winner.id
      ) {
        pick = fillerPool.find((c) => c.id !== winner.id) || pick;
      }
      strip.push(pick);
    }
  }
  return strip;
}
