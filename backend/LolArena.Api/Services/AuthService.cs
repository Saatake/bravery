using System.Security.Cryptography;
using System.Text;
using LolArena.Api.Interfaces;

namespace LolArena.Api.Services;

// Validacao de senha e assinatura de token HMAC-SHA256 para acesso a sala privada dos amigos
public sealed class AuthService : IAuthService
{
    private readonly string _appPassword;
    private readonly string _signingSecret;

    public AuthService(string appPassword, string signingSecret)
    {
        _appPassword = string.IsNullOrWhiteSpace(appPassword) ? "arena2026" : appPassword.Trim();
        _signingSecret = string.IsNullOrWhiteSpace(signingSecret)
            ? $"lol-arena-secret-{_appPassword}"
            : signingSecret.Trim();
    }

    public bool VerifyPassword(string password)
    {
        if (string.IsNullOrWhiteSpace(password))
        {
            return false;
        }

        var a = Encoding.UTF8.GetBytes(password.Trim());
        var b = Encoding.UTF8.GetBytes(_appPassword);
        return a.Length == b.Length && CryptographicOperations.FixedTimeEquals(a, b);
    }

    public string CreateSessionToken()
    {
        var payload = Encoding.UTF8.GetBytes($"authenticated:{_appPassword}");
        var key = Encoding.UTF8.GetBytes(_signingSecret);
        var hash = HMACSHA256.HashData(key, payload);
        return Convert.ToHexStringLower(hash);
    }

    public bool VerifySessionToken(string? token)
    {
        if (string.IsNullOrWhiteSpace(token))
        {
            return false;
        }

        var expected = CreateSessionToken();
        var a = Encoding.UTF8.GetBytes(token.Trim());
        var b = Encoding.UTF8.GetBytes(expected);
        return a.Length == b.Length && CryptographicOperations.FixedTimeEquals(a, b);
    }
}
