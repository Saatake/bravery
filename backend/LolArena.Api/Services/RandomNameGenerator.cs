namespace LolArena.Api.Services;

// Gera apelidos aleatorios no estilo Telinha para quem entra sem digitar um nome
public static class RandomNameGenerator
{
    private static readonly string[] Nouns =
    [
        "Poro", "Barao", "Arauto", "Dragao", "Krugue", "Grompe", "Aronguejo",
        "Sentinela", "Minion", "Canhao", "Acuamina", "Lobo", "Yordle", "Voidling",
        "Golem", "Espantalho", "Pirata", "Cacador", "Duelista", "Colosso",
        "Alquimista", "Cronomante", "Invocador", "Gladiador", "Mercenario",
        "Corsario", "Vigia", "Batedor", "Guardiao", "Mago", "Tanque",
        "Assassino", "Atirador", "Suporte", "Bruxo", "Samurai", "Monge",
        "Tita", "Espectro", "Fenix"
    ];

    private static readonly string[] Adjectives =
    [
        "Dourado", "Veloz", "Mistico", "Furioso", "Sombrio", "Radiante",
        "Caotico", "Lendario", "Brabo", "Ninja", "Tatico", "Hextech",
        "Desafiante", "Imortal", "Prismatico", "Selvagem", "Blindado",
        "Sonico", "Relampago", "Venenoso", "Gelado", "Flamejante",
        "Cosmico", "Ousado", "Malandro", "Supremo", "Fantasma", "Voraz",
        "Sabio", "Implacavel", "Furtivo", "Arcano", "Astral", "Cibernetico",
        "Ancestral", "Turbo", "Critico", "Soberano", "Rebelde", "Feroz"
    ];

    public static string Generate()
    {
        var first = Nouns[Random.Shared.Next(Nouns.Length)];
        var second = Adjectives[Random.Shared.Next(Adjectives.Length)];
        return $"{first} {second}";
    }

    public static string NormalizeOrGenerate(string? rawName)
    {
        var cleaned = rawName?.Trim();
        if (string.IsNullOrWhiteSpace(cleaned))
        {
            return Generate();
        }

        return cleaned.Length > 24 ? cleaned[..24].Trim() : cleaned;
    }
}
