export type PlayerId = "kim" | "edinho" | "joao";

export interface PlayerConfig {
  id: PlayerId;
  name: string;
  accentHex: string;
  accentGlow: string;
  badgeBg: string;
  borderActive: string;
  textAccent: string;
}
