using LolArena.Api.Services;

namespace LolArena.Api.Tests;

public sealed class RandomNameGeneratorTests
{
    [Fact]
    public void NormalizeOrGenerate_GeneratesFallbackForBlankInput()
    {
        var fromNull = RandomNameGenerator.NormalizeOrGenerate(null);
        var fromSpaces = RandomNameGenerator.NormalizeOrGenerate("    ");

        Assert.False(string.IsNullOrWhiteSpace(fromNull));
        Assert.False(string.IsNullOrWhiteSpace(fromSpaces));
    }

    [Fact]
    public void NormalizeOrGenerate_TrimsAndCapsLengthAt24Characters()
    {
        var longInput = "   NomeMuitoLongoParaCabernoSlotDaRoleta123456   ";

        var normalized = RandomNameGenerator.NormalizeOrGenerate(longInput);

        Assert.True(normalized.Length <= 24);
        Assert.False(normalized.StartsWith(' '));
        Assert.False(normalized.EndsWith(' '));
    }
}
