using System.Globalization;
using System.Text;
using LolArena.Api.Models;

namespace LolArena.Api.Services;

// Regras dos desafios aleatorios aplicadas no sorteio pelo servidor
public static class ChallengeRules
{
    public static readonly IReadOnlyList<string> GameplayIds =
    [
        "melee-only",
        "ranged-only",
        "no-mana",
        "tanks-only",
        "mages-only",
        "assassins-only",
        "fighters-only",
        "marksmen-only",
        "supports-only",
        "no-squishy-carries",
        "glass-cannon"
    ];

    // Letras com pelo menos 5 campeoes no LoL para sempre suportar trio e rerolls
    public static readonly IReadOnlyList<string> LetterIds =
    [
        "letter-a",
        "letter-b",
        "letter-c",
        "letter-g",
        "letter-j",
        "letter-k",
        "letter-l",
        "letter-m",
        "letter-n",
        "letter-r",
        "letter-s",
        "letter-t",
        "letter-v",
        "letter-z"
    ];

    public static readonly IReadOnlyList<string> AllIds =
        [.. GameplayIds, .. LetterIds];

    // Balanceia o sorteio: 35% chance de letra especifica e 65% de regra de gameplay
    public static string PickRandom(string? excludeId = null)
    {
        var primaryPool = Random.Shared.NextDouble() < 0.35 ? LetterIds : GameplayIds;
        var filtered = string.IsNullOrWhiteSpace(excludeId)
            ? primaryPool.ToList()
            : primaryPool.Where(id => id != excludeId).ToList();

        var pool = filtered.Count > 0 ? filtered : AllIds.ToList();
        return pool[Random.Shared.Next(pool.Count)];
    }

    public static bool Allows(string? challengeId, ChampionInfo champ)
    {
        if (string.IsNullOrWhiteSpace(challengeId))
        {
            return true;
        }

        if (challengeId.StartsWith("letter-", StringComparison.OrdinalIgnoreCase)
            && challengeId.Length == "letter-".Length + 1)
        {
            var letter = char.ToUpperInvariant(challengeId[^1]);
            return StartsWithLetter(champ.Name, letter);
        }

        return challengeId switch
        {
            "melee-only" => champ.AttackRange <= 325,
            "ranged-only" => champ.AttackRange > 325,
            "no-mana" => !champ.Partype.Equals("mana", StringComparison.OrdinalIgnoreCase),
            "tanks-only" => champ.Tags.Contains("Tank"),
            "mages-only" => champ.Tags.Contains("Mage"),
            "assassins-only" => champ.Tags.Contains("Assassin"),
            "fighters-only" => champ.Tags.Contains("Fighter"),
            "marksmen-only" => champ.Tags.Contains("Marksman"),
            "supports-only" => champ.Tags.Contains("Support"),
            "no-squishy-carries" => !champ.Tags.Contains("Mage") && !champ.Tags.Contains("Marksman"),
            "glass-cannon" => !champ.Tags.Contains("Tank") && !champ.Tags.Contains("Fighter"),
            _ => true
        };
    }

    private static bool StartsWithLetter(string name, char expectedUpperLetter)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            return false;
        }

        // Remove acentos antes de checar a primeira letra
        var normalized = name.Normalize(NormalizationForm.FormD);
        foreach (var ch in normalized)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(ch) != UnicodeCategory.NonSpacingMark)
            {
                return char.ToUpperInvariant(ch) == expectedUpperLetter;
            }
        }

        return false;
    }
}
