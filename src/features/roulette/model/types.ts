import { Champion } from "@/entities/champion";

export interface SpinJob {
  id: number;
  strip: Champion[];
  targetIndex: number;
  winner: Champion;
  durationMs: number;
}
