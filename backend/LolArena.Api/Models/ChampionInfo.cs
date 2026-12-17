using System.Text.Json.Serialization;

namespace LolArena.Api.Models;

// Representa um campeao carregado do Data Dragon da Riot
public sealed class ChampionInfo
{
    public string Id { get; set; } = string.Empty;
    public string Key { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public List<string> Tags { get; set; } = [];
    [JsonPropertyName("attackrange")]
    public double AttackRange { get; set; } = 150;
    public string Partype { get; set; } = "Mana";
    public string Icon { get; set; } = string.Empty;
    public string Loading { get; set; } = string.Empty;
    public string Splash { get; set; } = string.Empty;
}
