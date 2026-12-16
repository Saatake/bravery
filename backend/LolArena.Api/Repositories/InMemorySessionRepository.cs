using System.Collections.Concurrent;
using LolArena.Api.Interfaces;
using LolArena.Api.Models;

namespace LolArena.Api.Repositories;

// Repositorio em memoria thread-safe para as sessoes ativas.
// Salas publicas inativas por mais de 6 horas sao removidas automaticamente.
public sealed class InMemorySessionRepository : ISessionRepository
{
    private static readonly TimeSpan PublicRoomTtl = TimeSpan.FromHours(6);
    private readonly ConcurrentDictionary<string, SessionRoom> _rooms = new(StringComparer.OrdinalIgnoreCase);

    public SessionRoom? Get(string code)
    {
        CleanupExpiredPublicRooms();
        return _rooms.TryGetValue(code, out var room) ? room : null;
    }

    public SessionRoom GetOrCreatePrivateFriends()
    {
        return _rooms.GetOrAdd(SessionRoom.PrivateFriendsCode, _ => SessionRoom.CreatePrivateFriends());
    }

    public SessionRoom Save(SessionRoom room)
    {
        _rooms[room.Code] = room;
        return room;
    }

    public bool Exists(string code) => _rooms.ContainsKey(code);

    public IReadOnlyCollection<SessionRoom> GetAll() => _rooms.Values.ToList();

    public void Remove(string code) => _rooms.TryRemove(code, out _);

    private void CleanupExpiredPublicRooms()
    {
        var cutoff = DateTimeOffset.UtcNow - PublicRoomTtl;
        foreach (var pair in _rooms)
        {
            if (pair.Value.Mode == SessionMode.Public && pair.Value.UpdatedAt < cutoff)
            {
                _rooms.TryRemove(pair.Key, out _);
            }
        }
    }
}
