const ADJECTIVES = [
  "Poro",
  "Barão",
  "Arauto",
  "Dragão",
  "Krugue",
  "Grompe",
  "Aronguejo",
  "Sentinela",
  "Minion",
  "Canhão",
  "Mago",
  "Tanque",
  "Assassino",
  "Atirador",
];

const SUFFIXES = [
  "Dourado",
  "Veloz",
  "Místico",
  "Furioso",
  "Sombrio",
  "Radiante",
  "Caótico",
  "Lendário",
  "Brabo",
  "Ninja",
  "Tático",
  "Hextech",
];

export function generateRandomNickname(): string {
  const first = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const second = SUFFIXES[Math.floor(Math.random() * SUFFIXES.length)];
  return `${first} ${second}`;
}
