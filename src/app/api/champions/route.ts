import { NextResponse } from "next/server";
import { fetchChampionsFromRiot } from "@/entities/champion/api/riot";
import { isAuthenticated } from "@/shared/lib/auth";

export async function GET() {
  const authed = await isAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const data = await fetchChampionsFromRiot();
    return NextResponse.json(data);
  } catch (err) {
    console.error("Erro ao buscar campeões:", err);
    return NextResponse.json(
      { error: "Não foi possível carregar os campeões da Riot." },
      { status: 502 }
    );
  }
}
