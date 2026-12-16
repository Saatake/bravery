using LolArena.Api.DTOs;
using LolArena.Api.Hubs;
using LolArena.Api.Interfaces;
using LolArena.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;

namespace LolArena.Api.Controllers;

// Endpoints de historico de partidas, exclusivos da sala privada dos amigos
[ApiController]
[Route("api/matches")]
public sealed class MatchesController : ControllerBase
{
    private readonly IMatchService _matches;
    private readonly IAuthService _auth;
    private readonly IHubContext<ArenaHub> _hub;

    public MatchesController(
        IMatchService matches,
        IAuthService auth,
        IHubContext<ArenaHub> hub)
    {
        _matches = matches;
        _auth = auth;
        _hub = hub;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken ct)
    {
        if (!IsAuthorized())
        {
            return Unauthorized(new { error = "Nao autorizado" });
        }

        var list = await _matches.GetRecentAsync(ct);
        return Ok(new { matches = list });
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateMatchRequest request, CancellationToken ct)
    {
        if (!IsAuthorized())
        {
            return Unauthorized(new { error = "Nao autorizado" });
        }

        var updated = await _matches.CreateAsync(request, ct);
        await _hub.Clients.Group(SessionRoom.PrivateFriendsCode).SendAsync("MatchesUpdated", updated, ct);
        return Ok(new { matches = updated });
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        if (!IsAuthorized())
        {
            return Unauthorized(new { error = "Nao autorizado" });
        }

        var updated = await _matches.DeleteAsync(id, ct);
        await _hub.Clients.Group(SessionRoom.PrivateFriendsCode).SendAsync("MatchesUpdated", updated, ct);
        return Ok(new { matches = updated });
    }

    [HttpDelete]
    public async Task<IActionResult> ClearAll(CancellationToken ct)
    {
        if (!IsAuthorized())
        {
            return Unauthorized(new { error = "Nao autorizado" });
        }

        await _matches.ClearAllAsync(ct);
        await _hub.Clients.Group(SessionRoom.PrivateFriendsCode).SendAsync("MatchesUpdated", Array.Empty<MatchRecordDto>(), ct);
        return Ok(new { matches = Array.Empty<MatchRecordDto>() });
    }

    private bool IsAuthorized()
    {
        var token = AuthController.ExtractBearerToken(Request);
        return _auth.VerifySessionToken(token);
    }
}
