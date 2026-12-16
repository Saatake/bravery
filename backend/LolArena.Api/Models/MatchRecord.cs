namespace LolArena.Api.Models;

// Registro de partida salvo no PostgreSQL exclusivamente para a sala privada dos amigos
public sealed class MatchRecord
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public MatchOutcome Outcome { get; set; }
    public string? Note { get; set; }

    // Picks armazenados em JSONB no PostgreSQL para manter o schema simples e flexivel
    public string PicksJson { get; set; } = "{}";
}
