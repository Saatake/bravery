using System.Text.Json;
using System.Threading.RateLimiting;
using LolArena.Api.Hubs;
using LolArena.Api.Interfaces;
using LolArena.Api.Repositories;
using LolArena.Api.Services;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// Plataformas como Render injetam a porta dinamicamente na variavel de ambiente PORT
var port = Environment.GetEnvironmentVariable("PORT");
if (!string.IsNullOrWhiteSpace(port))
{
    builder.WebHost.UseUrls($"http://0.0.0.0:{port}");
}

builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
    });

builder.Services.AddSignalR()
    .AddJsonProtocol(options =>
    {
        options.PayloadSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
    });

builder.Services.AddMemoryCache();

// Configura PostgreSQL (Neon ou Supabase) quando a connection string estiver definida
var rawConnectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? builder.Configuration["DATABASE_URL"];

var connectionString = NormalizePostgresConnectionString(rawConnectionString);

if (!string.IsNullOrWhiteSpace(connectionString))
{
    builder.Services.AddDbContext<ArenaDbContext>(options =>
        options.UseNpgsql(connectionString));

    builder.Services.AddScoped<IMatchRepository, MatchRepository>();
}
else
{
    // Fallback em memoria para rodar localmente antes de conectar o banco
    builder.Services.AddSingleton<IMatchRepository, InMemoryMatchRepository>();
}

// Registro dos repositorios e servicos via injecao de dependencia
builder.Services.AddSingleton<ISessionRepository, InMemorySessionRepository>();
builder.Services.AddHttpClient<IChampionService, ChampionService>();

var appPassword = builder.Configuration["Auth:AppPassword"]
    ?? builder.Configuration["APP_PASSWORD"]
    ?? "arena2026";
var authSecret = builder.Configuration["Auth:Secret"]
    ?? builder.Configuration["AUTH_SECRET"]
    ?? string.Empty;

builder.Services.AddSingleton<IAuthService>(_ => new AuthService(appPassword, authSecret));
builder.Services.AddSingleton<ISessionService, SessionService>();
builder.Services.AddScoped<IMatchService, MatchService>();

// Configura CORS permitindo o frontend local e o dominio publicado na Vercel
var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>() ?? ["http://localhost:3000"];

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
    {
        policy
            .SetIsOriginAllowed(origin =>
            {
                if (allowedOrigins.Contains(origin, StringComparer.OrdinalIgnoreCase))
                {
                    return true;
                }
                return Uri.TryCreate(origin, UriKind.Absolute, out var uri)
                    && uri.Host.EndsWith(".vercel.app", StringComparison.OrdinalIgnoreCase);
            })
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    static string GetClientIp(HttpContext ctx)
    {
        var forwarded = ctx.Request.Headers["X-Forwarded-For"].FirstOrDefault();
        if (!string.IsNullOrWhiteSpace(forwarded))
        {
            return forwarded.Split(',')[0].Trim();
        }
        return ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown";
    }

    options.AddPolicy("auth-login", ctx =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: GetClientIp(ctx),
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 6,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            }));

    options.AddPolicy("create-session", ctx =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: GetClientIp(ctx),
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 15,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            }));
});

var app = builder.Build();

// Garante a criacao automatica da tabela no PostgreSQL sem derrubar o servidor se o banco demorar no startup
try
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetService<ArenaDbContext>();
    if (db is not null)
    {
        await db.Database.EnsureCreatedAsync();
    }
}
catch (Exception ex)
{
    app.Logger.LogError(ex, "Falha ao inicializar banco PostgreSQL no startup.");
}

app.UseCors("FrontendPolicy");
app.UseRateLimiter();

app.MapControllers();
app.MapHub<ArenaHub>("/hubs/arena");

app.Run();

// Converte URIs postgresql:// (padrao do Neon/Supabase) para o formato aceito pelo Npgsql
static string? NormalizePostgresConnectionString(string? input)
{
    if (string.IsNullOrWhiteSpace(input))
    {
        return null;
    }

    var trimmed = input.Trim().Trim('\'', '"');
    if (trimmed.StartsWith("psql ", StringComparison.OrdinalIgnoreCase))
    {
        trimmed = trimmed["psql ".Length..].Trim().Trim('\'', '"');
    }
    if (!trimmed.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase)
        && !trimmed.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase))
    {
        return trimmed;
    }

    var uri = new Uri(trimmed);
    var userInfo = uri.UserInfo.Split(':', 2);
    var username = Uri.UnescapeDataString(userInfo[0]);
    var password = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : string.Empty;
    var database = uri.AbsolutePath.TrimStart('/');
    var port = uri.Port > 0 ? uri.Port : 5432;

    return $"Host={uri.Host};Port={port};Database={database};Username={username};Password={password};SSL Mode=Require;Trust Server Certificate=true";
}
