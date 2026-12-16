using System.Text.Json;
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
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? builder.Configuration["DATABASE_URL"];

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

var app = builder.Build();

// Garante a criacao automatica da tabela no PostgreSQL quando a connection string estiver configurada
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetService<ArenaDbContext>();
    if (db is not null)
    {
        await db.Database.EnsureCreatedAsync();
    }
}

app.UseCors("FrontendPolicy");

app.MapControllers();
app.MapHub<ArenaHub>("/hubs/arena");

app.Run();
