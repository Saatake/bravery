namespace LolArena.Api.DTOs;

public sealed record MatchChampionPickDto(
    string Id,
    string Name,
    string Icon,
    List<string> Tags
);

public sealed record MatchPicksDto(
    MatchChampionPickDto Kim,
    MatchChampionPickDto Edinho,
    MatchChampionPickDto Joao
);

public sealed record CreateMatchRequest(
    string Outcome,
    string? Note,
    MatchPicksDto Picks
);

public sealed record MatchRecordDto(
    string Id,
    string CreatedAt,
    string Outcome,
    string? Note,
    MatchPicksDto Picks
);
