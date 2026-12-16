/** Generates the official OP.GG Arena build page URL in pt_BR for a champion */
export function getOpggArenaUrl(championId: string): string {
  const slug =
    championId === "MonkeyKing" ? "wukong" : championId.toLowerCase();
  return `https://op.gg/pt/lol/modes/arena/${slug}/build`;
}
