import { NextResponse } from "next/server";
import {
  DDRAGON_IMAGE_PATH_RE,
  DDRAGON_ORIGIN,
} from "@/entities/champion/lib/ddragon";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const path = searchParams.get("path") || "";

  if (!DDRAGON_IMAGE_PATH_RE.test(path)) {
    return NextResponse.json({ error: "Caminho inválido" }, { status: 400 });
  }

  try {
    const upstream = await fetch(`${DDRAGON_ORIGIN}${path}`, {
      next: { revalidate: 86400 },
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: "Imagem não encontrada" },
        { status: upstream.status }
      );
    }

    const contentType =
      upstream.headers.get("content-type") ||
      (path.endsWith(".png") ? "image/png" : "image/jpeg");
    const buffer = await upstream.arrayBuffer();

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control":
          "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Falha ao carregar imagem do Data Dragon" },
      { status: 502 }
    );
  }
}
