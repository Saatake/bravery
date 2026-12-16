import { NextResponse } from "next/server";
import { MatchRecord } from "@/entities/match";
import { getCloudMatches, saveCloudMatches } from "@/entities/match/api/server";
import { isCloudStorageEnabled } from "@/shared/api/redis";
import { isAuthenticated } from "@/shared/lib/auth";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  if (!isCloudStorageEnabled()) {
    return NextResponse.json({ mode: "local", matches: [] });
  }

  try {
    const matches = await getCloudMatches();
    return NextResponse.json({ mode: "cloud", matches });
  } catch (err) {
    console.error("Erro ao ler histórico na nuvem:", err);
    return NextResponse.json({ mode: "local", matches: [] });
  }
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const record = (await request.json()) as MatchRecord;
  if (!record?.id || !record?.picks?.kim || !record?.picks?.edinho || !record?.picks?.joao) {
    return NextResponse.json({ error: "Partida inválida" }, { status: 400 });
  }

  if (!isCloudStorageEnabled()) {
    return NextResponse.json({ mode: "local", ok: true });
  }

  try {
    const current = await getCloudMatches();
    const updated = [record, ...current].slice(0, 150);
    await saveCloudMatches(updated);
    return NextResponse.json({ mode: "cloud", matches: updated });
  } catch (err) {
    console.error("Erro ao salvar partida na nuvem:", err);
    return NextResponse.json(
      { error: "Falha ao salvar na nuvem" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const clearAll = searchParams.get("clear") === "1";

  if (!isCloudStorageEnabled()) {
    return NextResponse.json({ mode: "local", ok: true });
  }

  try {
    const current = await getCloudMatches();
    const updated = clearAll ? [] : current.filter((m) => m.id !== id);
    await saveCloudMatches(updated);
    return NextResponse.json({ mode: "cloud", matches: updated });
  } catch (err) {
    console.error("Erro ao remover partida na nuvem:", err);
    return NextResponse.json(
      { error: "Falha ao remover da nuvem" },
      { status: 500 }
    );
  }
}
