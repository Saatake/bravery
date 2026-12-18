using LolArena.Api.DTOs;
using LolArena.Api.Interfaces;
using LolArena.Api.Models;
using LolArena.Api.Repositories;
using LolArena.Api.Services;

namespace LolArena.Api.Tests;

public sealed class SessionServiceTests
{
    private sealed class FakeChampionService : IChampionService
    {
        private readonly List<ChampionInfo> _champions;

        public FakeChampionService(List<ChampionInfo>? champions = null)
        {
            _champions = champions ?? BuildDefaultChampions();
        }

        public Task<(string Version, List<ChampionInfo> Champions)> GetCatalogAsync(CancellationToken ct = default)
        {
            return Task.FromResult(("15.1.1", _champions));
        }
    }

    private static List<ChampionInfo> BuildDefaultChampions() =>
    [
        new() { Id = "Braum", Name = "Braum", Tags = ["Tank", "Support"], AttackRange = 125, Partype = "Mana" },
        new() { Id = "Brand", Name = "Brand", Tags = ["Mage"], AttackRange = 550, Partype = "Mana" },
        new() { Id = "Blitzcrank", Name = "Blitzcrank", Tags = ["Tank", "Fighter"], AttackRange = 125, Partype = "Mana" },
        new() { Id = "Briar", Name = "Briar", Tags = ["Fighter", "Assassin"], AttackRange = 125, Partype = "Vida" },
        new() { Id = "Zed", Name = "Zed", Tags = ["Assassin"], AttackRange = 125, Partype = "Energia" },
        new() { Id = "Zeri", Name = "Zeri", Tags = ["Marksman"], AttackRange = 500, Partype = "Mana" },
        new() { Id = "Ahri", Name = "Ahri", Tags = ["Mage", "Assassin"], AttackRange = 550, Partype = "Mana" },
        new() { Id = "Ashe", Name = "Ashe", Tags = ["Marksman", "Support"], AttackRange = 600, Partype = "Mana" }
    ];

    private static SessionService CreateService(List<ChampionInfo>? champions = null)
    {
        var repo = new InMemorySessionRepository();
        return new SessionService(repo, new FakeChampionService(champions));
    }

    [Fact]
    public void CreatePublicSession_StartsWithThreeEmptyPlaceholdersAndNoHistory()
    {
        var service = CreateService();

        var created = service.CreatePublicSession("Edinho");

        Assert.Equal(6, created.Code.Length);
        Assert.Equal("Edinho", created.SuggestedPlayerName);
        Assert.Equal("public", created.Room.Mode);
        Assert.False(created.Room.HasMatchHistory);
        Assert.Equal(3, created.Room.Slots.Count);
        Assert.All(created.Room.Slots, s =>
        {
            Assert.False(s.IsOccupied);
            Assert.False(s.IsFixed);
            Assert.Null(s.PlayerName);
        });
    }

    [Fact]
    public void JoinAndLeaveSlot_AssignsNextFreePositionAndRestoresPlaceholderOnDisconnect()
    {
        var service = CreateService();
        var created = service.CreatePublicSession(null);

        // Primeiro jogador ocupa posicao 0
        var afterFirst = service.JoinSlot(created.Code, "conn-1", "Jogador Um");
        Assert.True(afterFirst.Slots[0].IsOccupied);
        Assert.Equal("Jogador Um", afterFirst.Slots[0].PlayerName);
        Assert.False(afterFirst.Slots[1].IsOccupied);

        // Segundo jogador ocupa posicao 1
        var afterSecond = service.JoinSlot(created.Code, "conn-2", "");
        Assert.True(afterSecond.Slots[1].IsOccupied);
        Assert.False(string.IsNullOrWhiteSpace(afterSecond.Slots[1].PlayerName));

        // Quando o primeiro desconecta, o slot 0 volta a ficar vazio
        var left = service.LeaveByConnection("conn-1");
        Assert.NotNull(left);
        Assert.False(left.Value.Room.Slots[0].IsOccupied);
        Assert.Null(left.Value.Room.Slots[0].PlayerName);
        Assert.True(left.Value.Room.Slots[1].IsOccupied);
    }

    [Fact]
    public async Task RollAllAsync_PicksDistinctChampionsForAllOccupiedSlots()
    {
        var service = CreateService();
        var created = service.CreatePublicSession("P1");

        service.JoinSlot(created.Code, "c1", "P1");
        service.JoinSlot(created.Code, "c2", "P2");
        service.JoinSlot(created.Code, "c3", "P3");

        var updated = await service.RollAllAsync(created.Code, "c1");

        var ids = updated.Slots.Select(s => s.CurrentChampion?.Id).ToList();
        Assert.All(ids, id => Assert.NotNull(id));
        Assert.Equal(3, ids.Distinct().Count());
        Assert.NotNull(updated.LastSpinEvent);
        Assert.Equal("all", updated.LastSpinEvent!.Type);
    }

    [Fact]
    public async Task RollSoloAsync_RerollConsumesCountAndAvoidsPreviousChampion()
    {
        var service = CreateService();
        var created = service.CreatePublicSession("P1");
        service.JoinSlot(created.Code, "c1", "P1");

        var firstRoll = await service.RollSoloAsync(created.Code, "slot-1", false, "c1");
        var firstChampId = firstRoll.Slots[0].CurrentChampion!.Id;

        var afterReroll = await service.RollSoloAsync(created.Code, "slot-1", true, "c1");
        var secondChampId = afterReroll.Slots[0].CurrentChampion!.Id;

        Assert.NotEqual(firstChampId, secondChampId);
        Assert.Equal(1, afterReroll.Slots[0].RerollsLeft);
        Assert.Single(afterReroll.Slots[0].History);
        Assert.Equal(firstChampId, afterReroll.Slots[0].History[0].Id);
    }

    [Fact]
    public async Task RollAllAsync_RespectsLetterChallengeRule()
    {
        var service = CreateService();
        var created = service.CreatePublicSession("P1");
        service.JoinSlot(created.Code, "c1", "P1");
        service.JoinSlot(created.Code, "c2", "P2");
        service.JoinSlot(created.Code, "c3", "P3");

        service.SetChallenge(created.Code, "letter-b");
        var rolled = await service.RollAllAsync(created.Code, "c1");

        Assert.All(rolled.Slots, s =>
        {
            Assert.NotNull(s.CurrentChampion);
            Assert.StartsWith("B", s.CurrentChampion!.Name);
        });
    }

    [Fact]
    public async Task RollAllAsync_EnchanterFilterExcludesMageSupportsButKeepsTankSupports()
    {
        var customPool = new List<ChampionInfo>
        {
            new() { Id = "Lulu", Name = "Lulu", Tags = ["Support", "Mage"] },
            new() { Id = "Soraka", Name = "Soraka", Tags = ["Support", "Mage"] },
            new() { Id = "Yuumi", Name = "Yuumi", Tags = ["Support", "Mage"] },
            new() { Id = "Braum", Name = "Braum", Tags = ["Tank", "Support"] },
            new() { Id = "Leona", Name = "Leona", Tags = ["Tank", "Support"] },
            new() { Id = "Nautilus", Name = "Nautilus", Tags = ["Tank", "Support"] }
        };

        var service = CreateService(customPool);
        var created = service.CreatePublicSession("P1");
        service.JoinSlot(created.Code, "c1", "P1");
        service.JoinSlot(created.Code, "c2", "P2");
        service.JoinSlot(created.Code, "c3", "P3");

        service.UpdateFilters(created.Code, new BanlistFilterDto(["Enchanter"], []));
        var rolled = await service.RollAllAsync(created.Code, "c1");

        var pickedIds = rolled.Slots.Select(s => s.CurrentChampion!.Id).OrderBy(x => x).ToArray();
        Assert.Equal(["Braum", "Leona", "Nautilus"], pickedIds);
    }

    [Fact]
    public void GetPrivateFriendsSession_HasFixedFriendsAndMatchHistoryEnabled()
    {
        var service = CreateService();

        var room = service.GetPrivateFriendsSession();

        Assert.Equal(SessionRoom.PrivateFriendsCode, room.Code);
        Assert.Equal("private", room.Mode);
        Assert.True(room.HasMatchHistory);
        Assert.Equal(["Kim", "Edinho", "João Pedro"], room.Slots.Select(s => s.PlayerName!).ToArray());
        Assert.All(room.Slots, s => Assert.True(s.IsFixed));
    }

    [Fact]
    public void JoinSlot_FourthPlayerDoesNotOverwriteOccupiedSlots()
    {
        var service = CreateService();
        var created = service.CreatePublicSession("P1");

        service.JoinSlot(created.Code, "c1", "P1");
        service.JoinSlot(created.Code, "c2", "P2");
        service.JoinSlot(created.Code, "c3", "P3");

        // Quarto jogador entra apenas como espectador sem alterar os 3 slots existentes
        var afterFourth = service.JoinSlot(created.Code, "c4", "Espectador");

        Assert.Equal(["P1", "P2", "P3"], afterFourth.Slots.Select(s => s.PlayerName!).ToArray());
    }

    [Fact]
    public void JoinSlot_SameConnectionUpdatesNameWithoutOccupyingSecondSlot()
    {
        var service = CreateService();
        var created = service.CreatePublicSession("P1");

        service.JoinSlot(created.Code, "c1", "Nome Antigo");
        var updated = service.JoinSlot(created.Code, "c1", "Nome Novo");

        Assert.True(updated.Slots[0].IsOccupied);
        Assert.Equal("Nome Novo", updated.Slots[0].PlayerName);
        Assert.False(updated.Slots[1].IsOccupied);
        Assert.False(updated.Slots[2].IsOccupied);
    }

    [Fact]
    public async Task RollSoloAsync_ThrowsWhenNoRerollsLeft()
    {
        var service = CreateService();
        var created = service.CreatePublicSession("P1");
        service.JoinSlot(created.Code, "c1", "P1");

        await service.RollSoloAsync(created.Code, "slot-1", false, "c1");
        await service.RollSoloAsync(created.Code, "slot-1", true, "c1");
        await service.RollSoloAsync(created.Code, "slot-1", true, "c1");

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.RollSoloAsync(created.Code, "slot-1", true, "c1")
        );
    }

    [Fact]
    public async Task RollAllAsync_ThrowsWhenAvailablePoolIsSmallerThanPlayerCount()
    {
        var tinyPool = new List<ChampionInfo>
        {
            new() { Id = "Aatrox", Name = "Aatrox", Tags = ["Fighter"] },
            new() { Id = "Ahri", Name = "Ahri", Tags = ["Mage"] }
        };

        var service = CreateService(tinyPool);
        var created = service.CreatePublicSession("P1");
        service.JoinSlot(created.Code, "c1", "P1");
        service.JoinSlot(created.Code, "c2", "P2");
        service.JoinSlot(created.Code, "c3", "P3");

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.RollAllAsync(created.Code, "c1")
        );
    }

    [Fact]
    public async Task RollAllAsync_IgnoresConflictingClassBanWhenChallengeNeedsThatClass()
    {
        var supportPool = new List<ChampionInfo>
        {
            new() { Id = "Lulu", Name = "Lulu", Tags = ["Support", "Mage"] },
            new() { Id = "Braum", Name = "Braum", Tags = ["Tank", "Support"] },
            new() { Id = "Thresh", Name = "Thresh", Tags = ["Support", "Tank"] },
            new() { Id = "Zed", Name = "Zed", Tags = ["Assassin"] }
        };

        var service = CreateService(supportPool);
        var created = service.CreatePublicSession("P1");
        service.JoinSlot(created.Code, "c1", "P1");
        service.JoinSlot(created.Code, "c2", "P2");
        service.JoinSlot(created.Code, "c3", "P3");

        // Usuario baniu Support, mas ativou o desafio "supports-only"
        service.UpdateFilters(created.Code, new BanlistFilterDto(["Support"], []));
        service.SetChallenge(created.Code, "supports-only");

        var rolled = await service.RollAllAsync(created.Code, "c1");

        Assert.All(rolled.Slots, s =>
        {
            Assert.NotNull(s.CurrentChampion);
            Assert.Contains("Support", s.CurrentChampion!.Tags);
        });
    }

    [Fact]
    public void SessionLookupAndClearTable_HandlesMissingRoomsAndResetsState()
    {
        var service = CreateService();

        Assert.Null(service.GetSession("INEXISTENTE"));
        Assert.Throws<KeyNotFoundException>(() => service.JoinSlot("INEXISTENTE", "c1", "P1"));

        var created = service.CreatePublicSession("P1");
        service.JoinSlot(created.Code, "c1", "P1");
        service.SetFocusedSlot(created.Code, "slot-1");

        var cleared = service.ClearTable(created.Code);
        Assert.Null(cleared.FocusedSlotId);
        Assert.Null(cleared.LastSpinEvent);
        Assert.All(cleared.Slots, s =>
        {
            Assert.Null(s.CurrentChampion);
            Assert.Empty(s.History);
            Assert.Equal(SessionRoom.DefaultRerolls, s.RerollsLeft);
        });
    }
}
