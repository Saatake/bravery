import { NextResponse } from "next/server";
import { fetchChampionsFromRiot } from "@/entities/champion/api/riot";

export async function GET() {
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
