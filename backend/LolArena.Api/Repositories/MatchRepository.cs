using LolArena.Api.Interfaces;
using LolArena.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace LolArena.Api.Repositories;

// Repositorio responsavel pela persistencia das partidas no PostgreSQL
public sealed class MatchRepository : IMatchRepository
{
    private readonly ArenaDbContext _db;

    public MatchRepository(ArenaDbContext db)
    {
        _db = db;
    }

    public async Task<List<MatchRecord>> GetRecentAsync(int limit = 150, CancellationToken ct = default)
    {
        return await _db.Matches
            .AsNoTracking()
            .OrderByDescending(m => m.CreatedAt)
            .Take(limit)
            .ToListAsync(ct);
    }

    public async Task<MatchRecord> AddAsync(MatchRecord record, CancellationToken ct = default)
    {
        _db.Matches.Add(record);
        await _db.SaveChangesAsync(ct);
        return record;
    }

    public async Task<bool> DeleteAsync(Guid id, CancellationToken ct = default)
    {
        var deleted = await _db.Matches
            .Where(m => m.Id == id)
            .ExecuteDeleteAsync(ct);

        return deleted > 0;
    }

    public async Task ClearAllAsync(CancellationToken ct = default)
    {
        await _db.Matches.ExecuteDeleteAsync(ct);
    }
}
