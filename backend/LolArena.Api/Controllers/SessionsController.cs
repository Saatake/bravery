using LolArena.Api.DTOs;
using LolArena.Api.Interfaces;
using LolArena.Api.Models;
using LolArena.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace LolArena.Api.Controllers;

[ApiController]
[Route("api/sessions")]
public sealed class SessionsController : ControllerBase
{
    private readonly ISessionService _sessions;

    public SessionsController(ISessionService sessions)
    {
        _sessions = sessions;
    }

    // Cria uma nova sessao publica com codigo curto para compartilhar com amigos
    [HttpPost]
    [EnableRateLimiting("create-session")]
    public ActionResult<CreateSessionResponse> Create([FromBody] CreateSessionRequest? request)
    {
        var response = _sessions.CreatePublicSession(request?.PlayerName);
        return CreatedAtAction(nameof(GetByCode), new { code = response.Code }, response);
    }

    // Verifica se uma sessao publica existe e retorna seu estado atual
    [HttpGet("{code}")]
    public ActionResult<SessionRoomDto> GetByCode(string code)
    {
        if (code.Trim().Equals(SessionRoom.PrivateFriendsCode, StringComparison.OrdinalIgnoreCase))
        {
            return NotFound(new { error = "Sessao nao encontrada ou expirada." });
        }

        var room = _sessions.GetSession(code);
        if (room is null)
        {
            return NotFound(new { error = "Sessao nao encontrada ou expirada." });
        }

        return Ok(room);
    }

    // Gera um apelido aleatorio no estilo Telinha para sugerir no lobby
    [HttpGet("random-name")]
    public IActionResult GetRandomName()
    {
        return Ok(new { name = RandomNameGenerator.Generate() });
    }
}
