using System.Text.Json;
using LolArena.Api.DTOs;
using LolArena.Api.Interfaces;
using LolArena.Api.Models;

namespace LolArena.Api.Services;

// Orquestra o historico de partidas da sala privada usando o MatchRepository
public sealed class MatchService : IMatchService
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);
    private readonly IMatchRepository _repository;

    public MatchService(IMatchRepository repository)
    {
        _repository = repository;
    }

    public async Task<List<MatchRecordDto>> GetRecentAsync(CancellationToken ct = default)
    {
        var entities = await _repository.GetRecentAsync(150, ct);
        return entities.Select(ToDto).ToList();
    }

    public async Task<List<MatchRecordDto>> CreateAsync(CreateMatchRequest request, CancellationToken ct = default)
    {
        var entity = new MatchRecord
        {
            Id = Guid.NewGuid(),
            CreatedAt = DateTimeOffset.UtcNow,
            Outcome = ParseOutcome(request.Outcome),
            Note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim(),
            PicksJson = JsonSerializer.Serialize(request.Picks, JsonOptions)
        };

        await _repository.AddAsync(entity, ct);
        return await GetRecentAsync(ct);
    }

    public async Task<List<MatchRecordDto>> DeleteAsync(Guid id, CancellationToken ct = default)
    {
        await _repository.DeleteAsync(id, ct);
        return await GetRecentAsync(ct);
    }

    public async Task ClearAllAsync(CancellationToken ct = default)
    {
        await _repository.ClearAllAsync(ct);
    }

    private static MatchOutcome ParseOutcome(string raw)
    {
        return raw.Trim().ToLowerInvariant() switch
        {
            "first" => MatchOutcome.First,
            "second" => MatchOutcome.Second,
            "third" => MatchOutcome.Third,
            "fourth" => MatchOutcome.Fourth,
            "top4" => MatchOutcome.Top4,
            _ => MatchOutcome.Loss
        };
    }

    private static string FormatOutcome(MatchOutcome outcome)
    {
        return outcome switch
        {
            MatchOutcome.First => "first",
            MatchOutcome.Second => "second",
            MatchOutcome.Third => "third",
            MatchOutcome.Fourth => "fourth",
            MatchOutcome.Top4 => "top4",
            _ => "loss"
        };
    }

    private static MatchRecordDto ToDto(MatchRecord entity)
    {
        var picks = JsonSerializer.Deserialize<MatchPicksDto>(entity.PicksJson, JsonOptions)
            ?? throw new InvalidOperationException($"Picks invalidos na partida {entity.Id}.");

        return new MatchRecordDto(
            entity.Id.ToString(),
            entity.CreatedAt.ToString("O"),
            FormatOutcome(entity.Outcome),
            entity.Note,
            picks
        );
    }
}
