import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import {
  BanlistData,
  getCloudFilters,
  isCloudStorageEnabled,
  saveCloudFilters,
} from "@/lib/store";

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  if (!isCloudStorageEnabled()) {
    return NextResponse.json({ mode: "local", filters: null });
  }

  try {
    const filters = await getCloudFilters();
    return NextResponse.json({ mode: "cloud", filters });
  } catch (err) {
    console.error("Erro ao ler filtros na nuvem:", err);
    return NextResponse.json({ mode: "local", filters: null });
  }
}

export async function PUT(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const body = (await request.json()) as BanlistData;
  if (!Array.isArray(body.excludedClasses) || !Array.isArray(body.excludedChampionIds)) {
    return NextResponse.json({ error: "Filtros inválidos" }, { status: 400 });
  }

  if (!isCloudStorageEnabled()) {
    return NextResponse.json({ mode: "local", ok: true });
  }

  try {
    await saveCloudFilters(body);
    return NextResponse.json({ mode: "cloud", ok: true });
  } catch (err) {
    console.error("Erro ao salvar filtros na nuvem:", err);
    return NextResponse.json(
      { error: "Falha ao salvar filtros na nuvem" },
      { status: 500 }
    );
  }
}
