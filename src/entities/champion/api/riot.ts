import { Champion, ChampionClass } from "../model/types";

interface DDragonChampionRaw {
  id: string;
  key: string;
  name: string;
  title: string;
  tags: ChampionClass[];
  partype?: string;
  stats?: {
    attackrange?: number;
  };
}

interface DDragonResponse {
  data: Record<string, DDragonChampionRaw>;
}

export async function fetchChampionsFromRiot(): Promise<{
  version: string;
  champions: Champion[];
}> {
  const versionsRes = await fetch(
    "https://ddragon.leagueoflegends.com/api/versions.json",
    { next: { revalidate: 3600 } }
  );

  if (!versionsRes.ok) {
    throw new Error("Falha ao buscar versão do Data Dragon da Riot");
  }

  const versions = (await versionsRes.json()) as string[];
  const version = versions[0];

  const champsRes = await fetch(
    `https://ddragon.leagueoflegends.com/cdn/${version}/data/pt_BR/champion.json`,
    { next: { revalidate: 3600 } }
  );

  if (!champsRes.ok) {
    throw new Error("Falha ao buscar lista de campeões da Riot");
  }

  const json = (await champsRes.json()) as DDragonResponse;

  const champions: Champion[] = Object.values(json.data)
    .map((c) => ({
      id: c.id,
      key: c.key,
      name: c.name,
      title: c.title,
      tags: c.tags,
      attackrange: c.stats?.attackrange ?? 150,
      partype: c.partype ?? "Mana",
      icon: `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${c.id}.png`,
      loading: `https://ddragon.leagueoflegends.com/cdn/img/champion/loading/${c.id}_0.jpg`,
      splash: `https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${c.id}_0.jpg`,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  return { version, champions };
}
