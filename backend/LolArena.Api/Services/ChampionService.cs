using System.Net.Http.Json;
using System.Text.Json.Serialization;
using LolArena.Api.Interfaces;
using LolArena.Api.Models;
using Microsoft.Extensions.Caching.Memory;

namespace LolArena.Api.Services;

// Consulta o Data Dragon oficial da Riot Games e mantem cache de 1 hora em memoria
public sealed class ChampionService : IChampionService
{
    private const string CacheKey = "riot-ddragon-catalog-pt-br";
    private const string DDragonOrigin = "https://ddragon.leagueoflegends.com";

    private readonly HttpClient _http;
    private readonly IMemoryCache _cache;

    public ChampionService(HttpClient http, IMemoryCache cache)
    {
        _http = http;
        _cache = cache;
    }

    public async Task<(string Version, List<ChampionInfo> Champions)> GetCatalogAsync(CancellationToken ct = default)
    {
        if (_cache.TryGetValue<(string Version, List<ChampionInfo> Champions)>(CacheKey, out var cached))
        {
            return cached;
        }

        var versions = await _http.GetFromJsonAsync<List<string>>(
            $"{DDragonOrigin}/api/versions.json",
            ct
        ) ?? throw new InvalidOperationException("Nao foi possivel obter a versao do Data Dragon.");

        var version = versions[0];

        var payload = await _http.GetFromJsonAsync<DDragonChampionResponse>(
            $"{DDragonOrigin}/cdn/{version}/data/pt_BR/champion.json",
            ct
        ) ?? throw new InvalidOperationException("Nao foi possivel obter os campeoes do Data Dragon.");

        var champions = payload.Data.Values
            .Select(c => new ChampionInfo
            {
                Id = c.Id,
                Key = c.Key,
                Name = c.Name,
                Title = c.Title,
                Tags = c.Tags ?? [],
                AttackRange = c.Stats?.AttackRange ?? 150,
                Partype = string.IsNullOrWhiteSpace(c.Partype) ? "Mana" : c.Partype,
                Icon = $"{DDragonOrigin}/cdn/{version}/img/champion/{c.Id}.png",
                Loading = $"{DDragonOrigin}/cdn/img/champion/loading/{c.Id}_0.jpg",
                Splash = $"{DDragonOrigin}/cdn/img/champion/splash/{c.Id}_0.jpg"
            })
            .OrderBy(c => c.Name, StringComparer.CurrentCultureIgnoreCase)
            .ToList();

        var result = (version, champions);
        _cache.Set(CacheKey, result, TimeSpan.FromHours(1));
        return result;
    }

    private sealed class DDragonChampionResponse
    {
        [JsonPropertyName("data")]
        public Dictionary<string, DDragonChampionRaw> Data { get; set; } = [];
    }

    private sealed class DDragonChampionRaw
    {
        [JsonPropertyName("id")]
        public string Id { get; set; } = string.Empty;

        [JsonPropertyName("key")]
        public string Key { get; set; } = string.Empty;

        [JsonPropertyName("name")]
        public string Name { get; set; } = string.Empty;

        [JsonPropertyName("title")]
        public string Title { get; set; } = string.Empty;

        [JsonPropertyName("tags")]
        public List<string>? Tags { get; set; }

        [JsonPropertyName("partype")]
        public string? Partype { get; set; }

        [JsonPropertyName("stats")]
        public DDragonStatsRaw? Stats { get; set; }
    }

    private sealed class DDragonStatsRaw
    {
        [JsonPropertyName("attackrange")]
        public double? AttackRange { get; set; }
    }
}
