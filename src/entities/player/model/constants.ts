import { PlayerConfig, PlayerId } from "./types";

export const DEFAULT_REROLLS = 2;

export const PLAYERS: PlayerConfig[] = [
  {
    id: "kim",
    name: "Kim",
    accentHex: "#0AC8B9",
    accentGlow: "rgba(10, 200, 185, 0.28)",
    badgeBg: "rgba(10, 200, 185, 0.14)",
    borderActive: "#0AC8B9",
    textAccent: "text-[#0AC8B9]",
  },
  {
    id: "edinho",
    name: "Edinho",
    accentHex: "#C8AA6E",
    accentGlow: "rgba(200, 170, 110, 0.30)",
    badgeBg: "rgba(200, 170, 110, 0.16)",
    borderActive: "#C8AA6E",
    textAccent: "text-[#C8AA6E]",
  },
  {
    id: "joao",
    name: "João Pedro",
    accentHex: "#F43F5E",
    accentGlow: "rgba(244, 63, 94, 0.28)",
    badgeBg: "rgba(244, 63, 94, 0.14)",
    borderActive: "#F43F5E",
    textAccent: "text-[#F43F5E]",
  },
];

export function createPlayerMap<T>(factory: () => T): Record<PlayerId, T> {
  return {
    kim: factory(),
    edinho: factory(),
    joao: factory(),
  };
}
