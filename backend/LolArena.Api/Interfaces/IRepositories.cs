using LolArena.Api.Models;

namespace LolArena.Api.Interfaces;

// Contrato de acesso ao banco de dados (PostgreSQL) para o historico de partidas
public interface IMatchRepository
{
    Task<List<MatchRecord>> GetRecentAsync(int limit = 150, CancellationToken ct = default);
    Task<MatchRecord> AddAsync(MatchRecord record, CancellationToken ct = default);
    Task<bool> DeleteAsync(Guid id, CancellationToken ct = default);
    Task ClearAllAsync(CancellationToken ct = default);
}

// Contrato do repositorio em memoria que guarda as sessoes ativas
public interface ISessionRepository
{
    SessionRoom? Get(string code);
    SessionRoom GetOrCreatePrivateFriends();
    SessionRoom Save(SessionRoom room);
    bool Exists(string code);
    IReadOnlyCollection<SessionRoom> GetAll();
    void Remove(string code);
}
