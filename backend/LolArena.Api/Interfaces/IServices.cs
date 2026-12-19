using LolArena.Api.DTOs;
using LolArena.Api.Models;

namespace LolArena.Api.Interfaces;

public interface ISessionService
{
    CreateSessionResponse CreatePublicSession(string? playerName);
    SessionRoomDto? GetSession(string code);
    SessionRoomDto GetPrivateFriendsSession();
    SessionRoomDto JoinSlot(string code, string connectionId, string? playerName);
    (string Code, SessionRoomDto Room)? LeaveByConnection(string connectionId);
    Task<SessionRoomDto> RollAllAsync(string code, string triggeredBy, CancellationToken ct = default);
    Task<SessionRoomDto> RollSoloAsync(string code, string slotId, bool isReroll, string triggeredBy, CancellationToken ct = default);
    SessionRoomDto UpdateFilters(string code, BanlistFilterDto filters);
    SessionRoomDto SetChallenge(string code, string? challengeId);
    SessionRoomDto ShuffleChallenge(string code);
    SessionRoomDto SetFocusedSlot(string code, string? slotId);
    SessionRoomDto ClaimSlot(string code, string slotId, string connectionId);
    SessionRoomDto ReleaseSlot(string code, string connectionId);
    SessionRoomDto ClaimChairChampion(string code, string championId, string connectionId, string? explicitSlotId = null);
    SessionRoomDto AssignDictatorChampion(string code, string championId, string targetSlotId, string connectionId, string? explicitDictatorSlotId = null);
    SessionRoomDto ClearTable(string code);
}

public interface IMatchService
{
    Task<List<MatchRecordDto>> GetRecentAsync(CancellationToken ct = default);
    Task<List<MatchRecordDto>> CreateAsync(CreateMatchRequest request, CancellationToken ct = default);
    Task<List<MatchRecordDto>> DeleteAsync(Guid id, CancellationToken ct = default);
    Task ClearAllAsync(CancellationToken ct = default);
}

public interface IAuthService
{
    bool VerifyPassword(string password);
    string CreateSessionToken();
    bool VerifySessionToken(string? token);
}

public interface IChampionService
{
    Task<(string Version, List<ChampionInfo> Champions)> GetCatalogAsync(CancellationToken ct = default);
}
