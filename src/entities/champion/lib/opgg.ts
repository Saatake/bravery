/** Generates the official OP.GG Arena build page URL in pt_BR for a champion */
export function getOpggArenaUrl(championId: string): string {
  const slug =
    championId === "MonkeyKing" ? "wukong" : championId.toLowerCase();
  return `https://www.op.gg/modes/arena/${slug}/build?hl=pt_BR`;
}
