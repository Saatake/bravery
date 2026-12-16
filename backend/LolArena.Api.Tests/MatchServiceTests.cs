using LolArena.Api.DTOs;
using LolArena.Api.Repositories;
using LolArena.Api.Services;

namespace LolArena.Api.Tests;

public sealed class MatchServiceTests
{
    private static CreateMatchRequest BuildSampleRequest(string outcome = "first", string? note = "Gg facil")
    {
        return new CreateMatchRequest(
            outcome,
            note,
            new MatchPicksDto(
                new MatchChampionPickDto("Braum", "Braum", "/icon/braum.png", ["Tank"]),
                new MatchChampionPickDto("Ahri", "Ahri", "/icon/ahri.png", ["Mage"]),
                new MatchChampionPickDto("Zed", "Zed", "/icon/zed.png", ["Assassin"])
            )
        );
    }

    [Fact]
    public async Task CreateDeleteAndClear_ManagesMatchHistoryProperly()
    {
        var service = new MatchService(new InMemoryMatchRepository());

        var afterFirst = await service.CreateAsync(BuildSampleRequest("first", "Partida 1"));
        Assert.Single(afterFirst);
        Assert.Equal("first", afterFirst[0].Outcome);
        Assert.Equal("Braum", afterFirst[0].Picks.Kim.Name);

        var afterSecond = await service.CreateAsync(BuildSampleRequest("loss", "Partida 2"));
        Assert.Equal(2, afterSecond.Count);

        var idToDelete = Guid.Parse(afterSecond[0].Id);
        var afterDelete = await service.DeleteAsync(idToDelete);
        Assert.Single(afterDelete);

        await service.ClearAllAsync();
        var afterClear = await service.GetRecentAsync();
        Assert.Empty(afterClear);
    }
}
