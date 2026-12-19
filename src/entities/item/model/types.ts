export interface ArenaItem {
  id: string;
  name: string;
  icon: string;
  gold: number;
  tags: string[];
  isBoot: boolean;
}

export interface GeneratedArenaBuild {
  profileLabel: string;
  boot: ArenaItem | null;
  items: ArenaItem[];
}
