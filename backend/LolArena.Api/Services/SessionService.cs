using LolArena.Api.DTOs;
using LolArena.Api.Interfaces;
using LolArena.Api.Models;

namespace LolArena.Api.Services;

// Centraliza toda a regra de negocio das sessoes, alocacao de slots, filtros, desafios e sorteios
public sealed class SessionService : ISessionService
{
    private const string CodeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private readonly ISessionRepository _repository;
    private readonly IChampionService _champions;
    private readonly object _syncLock = new();

    public SessionService(ISessionRepository repository, IChampionService champions)
    {
        _repository = repository;
        _champions = champions;
    }

    public CreateSessionResponse CreatePublicSession(string? playerName)
    {
        var normalizedName = RandomNameGenerator.NormalizeOrGenerate(playerName);

        lock (_syncLock)
        {
            var code = GenerateUniqueCode();
            var room = SessionRoom.CreatePublic(code);
            _repository.Save(room);

            return new CreateSessionResponse(code, normalizedName, ToDto(room));
        }
    }

    public SessionRoomDto? GetSession(string code)
    {
        var normalized = NormalizeCode(code);
        var room = normalized == SessionRoom.PrivateFriendsCode
            ? _repository.GetOrCreatePrivateFriends()
            : _repository.Get(normalized);

        return room is null ? null : ToDto(room);
    }

    public SessionRoomDto GetPrivateFriendsSession()
    {
        lock (_syncLock)
        {
            var room = _repository.GetOrCreatePrivateFriends();
            return ToDto(room);
        }
    }

    // Coloca o jogador conectado no primeiro slot livre de uma sala publica.
    // Na sala privada dos amigos, os slots ja sao fixos e apenas devolvemos o estado atual.
    public SessionRoomDto JoinSlot(string code, string connectionId, string? playerName)
    {
        var normalized = NormalizeCode(code);

        lock (_syncLock)
        {
            var room = normalized == SessionRoom.PrivateFriendsCode
                ? _repository.GetOrCreatePrivateFriends()
                : _repository.Get(normalized) ?? throw new KeyNotFoundException("Sessao nao encontrada.");

            if (room.Mode == SessionMode.PrivateFriends)
            {
                return ToDto(room);
            }

            var finalName = RandomNameGenerator.NormalizeOrGenerate(playerName);

            var existing = room.Slots.FirstOrDefault(s => s.ConnectionId == connectionId);
            if (existing is not null)
            {
                existing.PlayerName = finalName;
                existing.IsOccupied = true;
                room.UpdatedAt = DateTimeOffset.UtcNow;
                _repository.Save(room);
                return ToDto(room);
            }

            var freeSlot = room.Slots.FirstOrDefault(s => !s.IsOccupied && !s.IsFixed);
            if (freeSlot is not null)
            {
                freeSlot.ConnectionId = connectionId;
                freeSlot.PlayerName = finalName;
                freeSlot.IsOccupied = true;
                room.UpdatedAt = DateTimeOffset.UtcNow;
                _repository.Save(room);
            }

            return ToDto(room);
        }
    }

    // Libera o slot quando o jogador desconecta do SignalR para voltar ao placeholder
    public (string Code, SessionRoomDto Room)? LeaveByConnection(string connectionId)
    {
        lock (_syncLock)
        {
            foreach (var room in _repository.GetAll())
            {
                if (room.Mode == SessionMode.PrivateFriends)
                {
                    continue;
                }

                var slot = room.Slots.FirstOrDefault(s => s.ConnectionId == connectionId);
                if (slot is null)
                {
                    continue;
                }

                slot.ConnectionId = null;
                slot.PlayerName = null;
                slot.IsOccupied = false;
                slot.CurrentChampion = null;
                slot.History.Clear();
                slot.RerollsLeft = SessionRoom.DefaultRerolls;
                room.UpdatedAt = DateTimeOffset.UtcNow;
                _repository.Save(room);

                return (room.Code, ToDto(room));
            }

            return null;
        }
    }

    public async Task<SessionRoomDto> RollAllAsync(string code, string triggeredBy, CancellationToken ct = default)
    {
        var (_, catalog) = await _champions.GetCatalogAsync(ct);

        lock (_syncLock)
        {
            var room = RequireRoom(code);
            var targetSlots = room.Slots.Where(s => s.IsOccupied || s.IsFixed).ToList();

            if (targetSlots.Count == 0)
            {
                throw new InvalidOperationException("Nenhum jogador na sala para sortear.");
            }

            var pool = GetAvailableChampions(catalog, room.Filters, room.ActiveChallengeId, targetSlots.Count);
            if (pool.Count < targetSlots.Count)
            {
                throw new InvalidOperationException(
                    $"Precisa de pelo menos {targetSlots.Count} campeoes disponiveis nos filtros."
                );
            }

            var picked = Shuffle(pool).Take(targetSlots.Count).ToList();
            var winners = new Dictionary<string, ChampionInfo>();

            for (var i = 0; i < targetSlots.Count; i++)
            {
                var slot = targetSlots[i];
                slot.CurrentChampion = picked[i];
                slot.History = [];
                slot.RerollsLeft = SessionRoom.DefaultRerolls;
                winners[slot.SlotId] = picked[i];
            }

            room.FocusedSlotId = null;
            room.LastSpinEvent = new SpinEvent
            {
                EventId = $"{Guid.NewGuid():N}",
                TriggeredBy = triggeredBy,
                Type = "all",
                Winners = winners
            };
            room.UpdatedAt = DateTimeOffset.UtcNow;

            _repository.Save(room);
            return ToDto(room);
        }
    }

    public async Task<SessionRoomDto> RollSoloAsync(
        string code,
        string slotId,
        bool isReroll,
        string triggeredBy,
        CancellationToken ct = default)
    {
        var (_, catalog) = await _champions.GetCatalogAsync(ct);

        lock (_syncLock)
        {
            var room = RequireRoom(code);
            var slot = room.Slots.FirstOrDefault(s => s.SlotId == slotId)
                ?? throw new KeyNotFoundException("Slot nao encontrado.");

            if (!slot.IsOccupied && !slot.IsFixed)
            {
                throw new InvalidOperationException("Este slot esta vazio.");
            }

            if (isReroll && slot.RerollsLeft <= 0)
            {
                throw new InvalidOperationException("Sem rerolls restantes para este jogador.");
            }

            var pool = GetAvailableChampions(catalog, room.Filters, room.ActiveChallengeId, 1);

            var takenByOthers = room.Slots
                .Where(s => s.SlotId != slotId && s.CurrentChampion is not null)
                .Select(s => s.CurrentChampion!.Id)
                .ToHashSet();

            var selfAvoid = new HashSet<string>();
            if (slot.CurrentChampion is not null)
            {
                selfAvoid.Add(slot.CurrentChampion.Id);
            }
            foreach (var prev in slot.History)
            {
                selfAvoid.Add(prev.Id);
            }

            var candidates = pool
                .Where(c => !takenByOthers.Contains(c.Id) && !selfAvoid.Contains(c.Id))
                .ToList();

            if (candidates.Count == 0)
            {
                candidates = pool.Where(c => !takenByOthers.Contains(c.Id)).ToList();
            }

            if (candidates.Count == 0)
            {
                throw new InvalidOperationException("Nao sobrou nenhum campeao disponivel nos filtros.");
            }

            var winner = candidates[Random.Shared.Next(candidates.Count)];

            if (isReroll && slot.CurrentChampion is not null)
            {
                slot.History.Add(slot.CurrentChampion);
                slot.RerollsLeft = Math.Max(0, slot.RerollsLeft - 1);
            }
            else if (!isReroll)
            {
                room.FocusedSlotId = slotId;
            }

            slot.CurrentChampion = winner;
            room.LastSpinEvent = new SpinEvent
            {
                EventId = $"{Guid.NewGuid():N}",
                TriggeredBy = triggeredBy,
                Type = "solo",
                SlotId = slotId,
                Winners = new Dictionary<string, ChampionInfo> { [slotId] = winner }
            };
            room.UpdatedAt = DateTimeOffset.UtcNow;

            _repository.Save(room);
            return ToDto(room);
        }
    }

    public SessionRoomDto UpdateFilters(string code, BanlistFilterDto filters)
    {
        lock (_syncLock)
        {
            var room = RequireRoom(code);
            room.Filters = new BanlistFilter
            {
                ExcludedClasses = filters.ExcludedClasses ?? [],
                ExcludedChampionIds = filters.ExcludedChampionIds ?? []
            };
            room.UpdatedAt = DateTimeOffset.UtcNow;
            _repository.Save(room);
            return ToDto(room);
        }
    }

    public SessionRoomDto SetChallenge(string code, string? challengeId)
    {
        lock (_syncLock)
        {
            var room = RequireRoom(code);
            room.ActiveChallengeId = string.IsNullOrWhiteSpace(challengeId) ? null : challengeId;
            room.UpdatedAt = DateTimeOffset.UtcNow;
            _repository.Save(room);
            return ToDto(room);
        }
    }

    public SessionRoomDto ShuffleChallenge(string code)
    {
        lock (_syncLock)
        {
            var room = RequireRoom(code);
            room.ActiveChallengeId = ChallengeRules.PickRandom(room.ActiveChallengeId);
            room.UpdatedAt = DateTimeOffset.UtcNow;
            _repository.Save(room);
            return ToDto(room);
        }
    }

    public SessionRoomDto SetFocusedSlot(string code, string? slotId)
    {
        lock (_syncLock)
        {
            var room = RequireRoom(code);
            room.FocusedSlotId = string.IsNullOrWhiteSpace(slotId) ? null : slotId;
            room.UpdatedAt = DateTimeOffset.UtcNow;
            _repository.Save(room);
            return ToDto(room);
        }
    }

    public SessionRoomDto ClearTable(string code)
    {
        lock (_syncLock)
        {
            var room = RequireRoom(code);
            foreach (var slot in room.Slots)
            {
                slot.CurrentChampion = null;
                slot.History.Clear();
                slot.RerollsLeft = SessionRoom.DefaultRerolls;
            }
            room.FocusedSlotId = null;
            room.LastSpinEvent = null;
            room.UpdatedAt = DateTimeOffset.UtcNow;
            _repository.Save(room);
            return ToDto(room);
        }
    }

    private SessionRoom RequireRoom(string code)
    {
        var normalized = NormalizeCode(code);
        var room = normalized == SessionRoom.PrivateFriendsCode
            ? _repository.GetOrCreatePrivateFriends()
            : _repository.Get(normalized);

        return room ?? throw new KeyNotFoundException("Sessao nao encontrada.");
    }

    private string GenerateUniqueCode()
    {
        for (var attempt = 0; attempt < 20; attempt++)
        {
            var chars = new char[6];
            for (var i = 0; i < chars.Length; i++)
            {
                chars[i] = CodeAlphabet[Random.Shared.Next(CodeAlphabet.Length)];
            }
            var candidate = new string(chars);
            if (!_repository.Exists(candidate) && candidate != SessionRoom.PrivateFriendsCode)
            {
                return candidate;
            }
        }

        return Guid.NewGuid().ToString("N")[..6].ToUpperInvariant();
    }

    private static string NormalizeCode(string code) => code.Trim().ToUpperInvariant();

    private static List<ChampionInfo> GetAvailableChampions(
        List<ChampionInfo> all,
        BanlistFilter filters,
        string? activeChallengeId,
        int minRequired)
    {
        var excludedClasses = filters.ExcludedClasses;
        var champSet = filters.ExcludedChampionIds.ToHashSet();

        if (!string.IsNullOrWhiteSpace(activeChallengeId))
        {
            var challengePool = all.Where(c => ChallengeRules.Allows(activeChallengeId, c)).ToList();
            var withUserBans = challengePool
                .Where(c => !champSet.Contains(c.Id) && !excludedClasses.Any(cls => MatchesFilterClass(c, cls)))
                .ToList();

            if (withUserBans.Count < minRequired)
            {
                return challengePool.Where(c => !champSet.Contains(c.Id)).ToList();
            }

            return withUserBans;
        }

        return all
            .Where(c => !champSet.Contains(c.Id) && !excludedClasses.Any(cls => MatchesFilterClass(c, cls)))
            .ToList();
    }

    // "Enchanter" filtra apenas suportes magos/encantadores, preservando suportes tanque, Pyke e Senna
    private static bool MatchesFilterClass(ChampionInfo champ, string filterClass)
    {
        if (filterClass.Equals("Enchanter", StringComparison.OrdinalIgnoreCase))
        {
            return champ.Tags.Contains("Support")
                && !champ.Tags.Contains("Tank")
                && !champ.Tags.Contains("Fighter")
                && !champ.Tags.Contains("Assassin")
                && !champ.Tags.Contains("Marksman");
        }

        return champ.Tags.Contains(filterClass);
    }

    private static List<T> Shuffle<T>(List<T> source)
    {
        var copy = new List<T>(source);
        for (var i = copy.Count - 1; i > 0; i--)
        {
            var j = Random.Shared.Next(i + 1);
            (copy[i], copy[j]) = (copy[j], copy[i]);
        }
        return copy;
    }

    private static SessionRoomDto ToDto(SessionRoom room)
    {
        return new SessionRoomDto(
            room.Code,
            room.Mode == SessionMode.PrivateFriends ? "private" : "public",
            room.HasMatchHistory,
            room.UpdatedAt.ToUnixTimeMilliseconds(),
            room.Slots.Select(s => new PlayerSlotDto(
                s.Index,
                s.SlotId,
                s.PlayerName,
                s.IsOccupied,
                s.IsFixed,
                s.CurrentChampion,
                s.History.ToList(),
                s.RerollsLeft
            )).ToList(),
            new BanlistFilterDto(
                room.Filters.ExcludedClasses.ToList(),
                room.Filters.ExcludedChampionIds.ToList()
            ),
            room.FocusedSlotId,
            room.ActiveChallengeId,
            room.LastSpinEvent is null
                ? null
                : new SpinEventDto(
                    room.LastSpinEvent.EventId,
                    room.LastSpinEvent.TriggeredBy,
                    room.LastSpinEvent.Type,
                    room.LastSpinEvent.SlotId,
                    new Dictionary<string, ChampionInfo>(room.LastSpinEvent.Winners)
                )
        );
    }
}
