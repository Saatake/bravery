// Paleta visual dos 3 slots da roleta, reutilizada tanto nas sessoes publicas quanto na privada
export interface SlotVisualTheme {
  accentHex: string;
  accentGlow: string;
  badgeBg: string;
  borderActive: string;
  textAccent: string;
}

export const SLOT_THEMES: SlotVisualTheme[] = [
  {
    accentHex: "#0AC8B9",
    accentGlow: "rgba(10, 200, 185, 0.28)",
    badgeBg: "rgba(10, 200, 185, 0.14)",
    borderActive: "#0AC8B9",
    textAccent: "text-[#0AC8B9]",
  },
  {
    accentHex: "#C8AA6E",
    accentGlow: "rgba(200, 170, 110, 0.30)",
    badgeBg: "rgba(200, 170, 110, 0.16)",
    borderActive: "#C8AA6E",
    textAccent: "text-[#C8AA6E]",
  },
  {
    accentHex: "#F43F5E",
    accentGlow: "rgba(244, 63, 94, 0.28)",
    badgeBg: "rgba(244, 63, 94, 0.14)",
    borderActive: "#F43F5E",
    textAccent: "text-[#F43F5E]",
  },
];

export function getSlotTheme(index: number): SlotVisualTheme {
  return SLOT_THEMES[index % SLOT_THEMES.length];
}
