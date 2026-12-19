namespace LolArena.Api.Models;

// Guarda a banlist ativa na sala (classes e campeoes especificos excluidos do sorteio)
public sealed class BanlistFilter
{
    public List<string> ExcludedClasses { get; set; } = [];
    public List<string> ExcludedChampionIds { get; set; } = [];
}

// Registro de quem clicou primeiro em um campeao durante a Troca de Cadeiras
public sealed class ChairClaim
{
    public string SlotId { get; set; } = string.Empty;
    public string PlayerName { get; set; } = string.Empty;
    public int SlotIndex { get; set; }
}

// Evento enviado via SignalR quando acontece um sorteio para sincronizar a animacao da roleta
public sealed class SpinEvent
{
    public string EventId { get; set; } = string.Empty;
    public string TriggeredBy { get; set; } = string.Empty;
    public string Type { get; set; } = "all"; // "all" ou "solo"
    public string? SlotId { get; set; }
    public Dictionary<string, ChampionInfo> Winners { get; set; } = [];
    public string? SurpriseEvent { get; set; }
}

// Estado completo de uma sessao de sorteio
public sealed class SessionRoom
{
    public const int DefaultRerolls = 2;
    public const string PrivateFriendsCode = "AMIGOS";

    public string Code { get; set; } = string.Empty;
    public SessionMode Mode { get; set; } = SessionMode.Public;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
    public List<PlayerSlot> Slots { get; set; } = [];
    public BanlistFilter Filters { get; set; } = new();
    public string? FocusedSlotId { get; set; }
    public string? ActiveChallengeId { get; set; }
    public string? ActiveSurpriseEvent { get; set; }
    public string? SurpriseEventSeed { get; set; }
    public string? DictatorSlotId { get; set; }
    public List<ChampionInfo> ChairChampions { get; set; } = [];
    public Dictionary<string, ChairClaim> ChairClaims { get; set; } = [];
    public SpinEvent? LastSpinEvent { get; set; }

    // Apenas a sala privada dos amigos persiste historico no PostgreSQL
    public bool HasMatchHistory => Mode == SessionMode.PrivateFriends;

    // Cria uma sala publica com 3 slots vazios prontos para receber jogadores
    public static SessionRoom CreatePublic(string code)
    {
        return new SessionRoom
        {
            Code = code,
            Mode = SessionMode.Public,
            Slots =
            [
                new PlayerSlot { Index = 0, SlotId = "slot-1", IsOccupied = false, IsFixed = false },
                new PlayerSlot { Index = 1, SlotId = "slot-2", IsOccupied = false, IsFixed = false },
                new PlayerSlot { Index = 2, SlotId = "slot-3", IsOccupied = false, IsFixed = false }
            ]
        };
    }

    // Cria a sala fixa dos amigos com os 3 nomes nas posicoes certas
    public static SessionRoom CreatePrivateFriends()
    {
        return new SessionRoom
        {
            Code = PrivateFriendsCode,
            Mode = SessionMode.PrivateFriends,
            Slots =
            [
                new PlayerSlot { Index = 0, SlotId = "kim", PlayerName = "Kim", IsOccupied = true, IsFixed = true },
                new PlayerSlot { Index = 1, SlotId = "edinho", PlayerName = "Edinho", IsOccupied = true, IsFixed = true },
                new PlayerSlot { Index = 2, SlotId = "joao", PlayerName = "João Pedro", IsOccupied = true, IsFixed = true }
            ]
        };
    }
}
