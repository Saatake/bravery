namespace LolArena.Api.Models;

// Representa um dos 3 lugares na roleta da sala.
// Em salas publicas o slot comeca vazio (placeholder) e e preenchido quando alguem entra.
public sealed class PlayerSlot
{
    public int Index { get; set; }
    public string SlotId { get; set; } = string.Empty;
    public string? ConnectionId { get; set; }
    public string? PlayerName { get; set; }
    public bool IsOccupied { get; set; }
    public bool IsFixed { get; set; }
    public ChampionInfo? CurrentChampion { get; set; }
    public List<ChampionInfo> History { get; set; } = [];
    public int RerollsLeft { get; set; } = 2;
}
