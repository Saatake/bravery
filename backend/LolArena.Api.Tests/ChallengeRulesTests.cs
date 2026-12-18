using LolArena.Api.Models;
using LolArena.Api.Services;

namespace LolArena.Api.Tests;

public sealed class ChallengeRulesTests
{
    [Fact]
    public void LetterChallenge_MatchesSpecificStartingLetterIgnoringCaseAndAccents()
    {
        var braum = new ChampionInfo { Id = "Braum", Name = "Braum" };
        var zed = new ChampionInfo { Id = "Zed", Name = "Zed" };
        var accented = new ChampionInfo { Id = "Aurelion", Name = "Áurelion" };

        Assert.True(ChallengeRules.Allows("letter-b", braum));
        Assert.False(ChallengeRules.Allows("letter-b", zed));
        Assert.True(ChallengeRules.Allows("letter-a", accented));
    }

    [Fact]
    public void GameplayChallenges_FilterByRangeResourceAndClass()
    {
        var zed = new ChampionInfo { Id = "Zed", Name = "Zed", AttackRange = 125, Partype = "Energia", Tags = ["Assassin"] };
        var lux = new ChampionInfo { Id = "Lux", Name = "Lux", AttackRange = 550, Partype = "Mana", Tags = ["Mage", "Support"] };

        Assert.True(ChallengeRules.Allows("melee-only", zed));
        Assert.False(ChallengeRules.Allows("melee-only", lux));

        Assert.True(ChallengeRules.Allows("ranged-only", lux));
        Assert.False(ChallengeRules.Allows("ranged-only", zed));

        Assert.True(ChallengeRules.Allows("no-mana", zed));
        Assert.False(ChallengeRules.Allows("no-mana", lux));

        Assert.True(ChallengeRules.Allows("mages-only", lux));
        Assert.False(ChallengeRules.Allows("mages-only", zed));
    }

    [Fact]
    public void PickRandom_NeverRepeatsExcludedChallenge()
    {
        for (var i = 0; i < 30; i++)
        {
            var picked = ChallengeRules.PickRandom("letter-b");
            Assert.NotEqual("letter-b", picked);
            Assert.Contains(picked, ChallengeRules.AllIds);
        }
    }

    [Fact]
    public void Allows_HandlesEmptyChallengeUnknownIdAndEmptyChampionNameSafely()
    {
        var emptyNameChamp = new ChampionInfo { Id = "Empty", Name = "" };
        var normalChamp = new ChampionInfo { Id = "Zed", Name = "Zed" };

        Assert.True(ChallengeRules.Allows(null, normalChamp));
        Assert.True(ChallengeRules.Allows("", normalChamp));
        Assert.True(ChallengeRules.Allows("desafio-desconhecido", normalChamp));
        Assert.False(ChallengeRules.Allows("letter-a", emptyNameChamp));
    }
}
