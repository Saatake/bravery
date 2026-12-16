using LolArena.Api.Services;

namespace LolArena.Api.Tests;

public sealed class AuthServiceTests
{
    [Fact]
    public void VerifyPassword_AcceptsCorrectAndRejectsWrongPassword()
    {
        var auth = new AuthService("segredo123", "chave-hmac");

        Assert.True(auth.VerifyPassword("segredo123"));
        Assert.True(auth.VerifyPassword("  segredo123  "));
        Assert.False(auth.VerifyPassword("errada"));
        Assert.False(auth.VerifyPassword(""));
    }

    [Fact]
    public void SessionToken_ValidatesSignedTokenAndRejectsTamperedOne()
    {
        var auth = new AuthService("segredo123", "chave-hmac");

        var token = auth.CreateSessionToken();

        Assert.False(string.IsNullOrWhiteSpace(token));
        Assert.True(auth.VerifySessionToken(token));
        Assert.False(auth.VerifySessionToken(token + "x"));
        Assert.False(auth.VerifySessionToken(null));
    }
}
