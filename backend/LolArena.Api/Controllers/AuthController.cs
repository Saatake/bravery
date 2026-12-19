using LolArena.Api.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace LolArena.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController : ControllerBase
{
    private readonly IAuthService _auth;

    public AuthController(IAuthService auth)
    {
        _auth = auth;
    }

    public sealed record LoginRequest(string Password);

    // Valida a senha da sala privada e devolve o token assinado
    [HttpPost("login")]
    [EnableRateLimiting("auth-login")]
    public IActionResult Login([FromBody] LoginRequest request)
    {
        if (!_auth.VerifyPassword(request.Password))
        {
            return Unauthorized(new { ok = false, error = "Senha incorreta. Tenta de novo!" });
        }

        var token = _auth.CreateSessionToken();
        return Ok(new { ok = true, token });
    }

    [HttpGet("verify")]
    public IActionResult Verify()
    {
        var token = ExtractBearerToken(Request);
        return Ok(new { authenticated = _auth.VerifySessionToken(token) });
    }

    internal static string? ExtractBearerToken(HttpRequest request)
    {
        var header = request.Headers.Authorization.ToString();
        if (header.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            return header["Bearer ".Length..].Trim();
        }
        return null;
    }
}
