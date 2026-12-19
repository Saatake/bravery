using LolArena.Api.Models;

namespace LolArena.Api.DTOs;

public sealed record CreateSessionRequest(string? PlayerName);

public sealed record CreateSessionResponse(
    string Code,
    string SuggestedPlayerName,
    SessionRoomDto Room
);

public sealed record ChairClaimDto(
    string SlotId,
    string PlayerName,
    int SlotIndex
);

public sealed record SessionRoomDto(
    string Code,
    string Mode,
    bool HasMatchHistory,
    long UpdatedAt,
    List<PlayerSlotDto> Slots,
    BanlistFilterDto Filters,
    string? FocusedSlotId,
    string? ActiveChallengeId,
    SpinEventDto? LastSpinEvent,
    string? ActiveSurpriseEvent = null,
    List<ChampionInfo>? ChairChampions = null,
    Dictionary<string, ChairClaimDto>? ChairClaims = null,
    string? DictatorSlotId = null,
    string? SurpriseEventSeed = null
);

public sealed record PlayerSlotDto(
    int Index,
    string SlotId,
    string? PlayerName,
    bool IsOccupied,
    bool IsFixed,
    ChampionInfo? CurrentChampion,
    List<ChampionInfo> History,
    int RerollsLeft,
    bool IsConnected = false
);

public sealed record BanlistFilterDto(
    List<string> ExcludedClasses,
    List<string> ExcludedChampionIds
);

public sealed record SpinEventDto(
    string EventId,
    string TriggeredBy,
    string Type,
    string? SlotId,
    Dictionary<string, ChampionInfo> Winners,
    string? SurpriseEvent = null
);
