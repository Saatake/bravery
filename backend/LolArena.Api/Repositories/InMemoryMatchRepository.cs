using System.Collections.Concurrent;
using LolArena.Api.Interfaces;
using LolArena.Api.Models;

namespace LolArena.Api.Repositories;

// Fallback em memoria usado apenas quando a connection string do PostgreSQL ainda nao foi configurada
public sealed class InMemoryMatchRepository : IMatchRepository
{
    private readonly ConcurrentDictionary<Guid, MatchRecord> _items = new();

    public Task<List<MatchRecord>> GetRecentAsync(int limit = 150, CancellationToken ct = default)
    {
        var list = _items.Values
            .OrderByDescending(m => m.CreatedAt)
            .Take(limit)
            .ToList();

        return Task.FromResult(list);
    }

    public Task<MatchRecord> AddAsync(MatchRecord record, CancellationToken ct = default)
    {
        _items[record.Id] = record;
        return Task.FromResult(record);
    }

    public Task<bool> DeleteAsync(Guid id, CancellationToken ct = default)
    {
        return Task.FromResult(_items.TryRemove(id, out _));
    }

    public Task ClearAllAsync(CancellationToken ct = default)
    {
        _items.Clear();
        return Task.CompletedTask;
    }
}
