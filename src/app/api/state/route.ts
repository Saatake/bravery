import { NextResponse } from "next/server";
import { LiveRoomState } from "@/entities/room";
import {
  getCloudRoomState,
  saveCloudRoomState,
} from "@/entities/room/api/server";
import { isCloudStorageEnabled } from "@/shared/api/redis";
import { isAuthenticated } from "@/shared/lib/auth";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  if (!isCloudStorageEnabled()) {
    return NextResponse.json({ mode: "local", state: null });
  }

  try {
    const state = await getCloudRoomState();
    return NextResponse.json({ mode: "cloud", state });
  } catch (err) {
    console.error("Erro ao ler estado da sala na nuvem:", err);
    return NextResponse.json({ mode: "local", state: null });
  }
}

export async function PUT(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  if (!isCloudStorageEnabled()) {
    return NextResponse.json({ mode: "local", ok: true });
  }

  try {
    const body = (await request.json()) as Partial<LiveRoomState>;
    const existing = await getCloudRoomState();

    const merged: LiveRoomState = {
      updatedAt: Date.now(),
      senderId: body.senderId || existing?.senderId || "unknown",
      currentChamps: body.currentChamps ??
        existing?.currentChamps ?? { kim: null, edinho: null, joao: null },
      history: body.history ??
        existing?.history ?? { kim: [], edinho: [], joao: [] },
      rerolls: body.rerolls ??
        existing?.rerolls ?? { kim: 2, edinho: 2, joao: 2 },
      focusedPlayerId:
        body.focusedPlayerId !== undefined
          ? body.focusedPlayerId
          : (existing?.focusedPlayerId ?? null),
      activeChallengeId:
        body.activeChallengeId !== undefined
          ? body.activeChallengeId
          : (existing?.activeChallengeId ?? null),
      lastSpinEvent:
        body.lastSpinEvent !== undefined
          ? body.lastSpinEvent
          : (existing?.lastSpinEvent ?? null),
      matchesUpdatedAt:
        body.matchesUpdatedAt ?? existing?.matchesUpdatedAt ?? 0,
      filtersUpdatedAt:
        body.filtersUpdatedAt ?? existing?.filtersUpdatedAt ?? 0,
    };

    await saveCloudRoomState(merged);
    return NextResponse.json({ mode: "cloud", state: merged });
  } catch (err) {
    console.error("Erro ao salvar estado da sala na nuvem:", err);
    return NextResponse.json(
      { error: "Falha ao sincronizar sala" },
      { status: 500 }
    );
  }
}
