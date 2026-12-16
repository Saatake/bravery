namespace LolArena.Api.Services;

// Gera apelidos aleatorios no estilo Telinha para quem entra sem digitar um nome
public static class RandomNameGenerator
{
    private static readonly string[] Adjectives =
    [
        "Poro", "Barao", "Arauto", "Dragao", "Krugue", "Grompe", "Aronguejo",
        "Sentinela", "Minion", "Canhao", "Mago", "Tanque", "Assassino", "Atirador"
    ];

    private static readonly string[] Suffixes =
    [
        "Dourado", "Veloz", "Mistico", "Furioso", "Sombrio", "Radiante",
        "Caotico", "Lendario", "Brabo", "Ninja", "Tatico", "Hextech"
    ];

    public static string Generate()
    {
        var first = Adjectives[Random.Shared.Next(Adjectives.Length)];
        var second = Suffixes[Random.Shared.Next(Suffixes.Length)];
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
