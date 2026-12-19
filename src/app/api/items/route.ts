import { NextResponse } from "next/server";
import { buildDdragonProxyUrl, DDRAGON_ORIGIN } from "@/entities/champion";
import { ArenaItem } from "@/entities/item";

interface DDragonItemRaw {
  name: string;
  tags?: string[];
  maps?: Record<string, boolean>;
  gold?: {
    total?: number;
    purchasable?: boolean;
  };
  into?: string[];
  inStore?: boolean;
  requiredChampion?: string;
  requiredAlly?: string;
}

interface DDragonItemsResponse {
  data: Record<string, DDragonItemRaw>;
}

export async function GET() {
  try {
    const versionsRes = await fetch(`${DDRAGON_ORIGIN}/api/versions.json`, {
      next: { revalidate: 3600 },
    });
    if (!versionsRes.ok) {
      throw new Error("Falha ao buscar versão do Data Dragon");
    }
    const versions = (await versionsRes.json()) as string[];
    const version = versions[0];

    const itemsRes = await fetch(
      `${DDRAGON_ORIGIN}/cdn/${version}/data/pt_BR/item.json`,
      { next: { revalidate: 3600 } }
    );
    if (!itemsRes.ok) {
      throw new Error("Falha ao buscar itens do Data Dragon");
    }

    const json = (await itemsRes.json()) as DDragonItemsResponse;
    const seenNames = new Set<string>();
    const items: ArenaItem[] = [];

    for (const [id, raw] of Object.entries(json.data)) {
      // Only Arena map (map 30) purchasable items
      if (!raw.maps?.["30"]) continue;
      if (raw.inStore === false || raw.gold?.purchasable === false) continue;
      if (raw.requiredChampion || raw.requiredAlly) continue;

      const tags = raw.tags ?? [];
      if (tags.includes("Consumable") || tags.includes("Trinket")) continue;

      const totalGold = raw.gold?.total ?? 0;
      const isBoot = tags.includes("Boots");

      if (isBoot) {
        // Arena tier-2 boots cost ~500g (and have no further upgrades)
        if (totalGold < 450 || totalGold > 1400) continue;
        if (raw.into && raw.into.length > 0) continue;
      } else {
        // Only Arena purchasable Legendaries (2500g):
        // excludes 2250g Legendary Anvils, 2750g Prismatic items, 4000g Prismatic Anvil, and 6000g Quest items
        if (totalGold !== 2500) continue;
        if (raw.into && raw.into.length > 0) continue;
      }

      if (seenNames.has(raw.name)) continue;
      seenNames.add(raw.name);

      items.push({
        id,
        name: raw.name,
        icon: buildDdragonProxyUrl(`/cdn/${version}/img/item/${id}.png`),
        gold: totalGold,
        tags,
        isBoot,
      });
    }

    return NextResponse.json({ version, items });
  } catch (err) {
    console.error("Erro ao carregar itens do Arena:", err);
    return NextResponse.json(
      { error: "Não foi possível carregar os itens do Arena." },
      { status: 502 }
    );
  }
}
