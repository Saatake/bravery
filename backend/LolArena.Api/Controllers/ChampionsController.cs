using LolArena.Api.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace LolArena.Api.Controllers;

[ApiController]
[Route("api/champions")]
public sealed class ChampionsController : ControllerBase
{
    private readonly IChampionService _champions;

    public ChampionsController(IChampionService champions)
    {
        _champions = champions;
    }

    // Retorna o catalogo de campeoes em pt_BR direto do Data Dragon (com cache de 1h)
    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken ct)
    {
        var (version, champions) = await _champions.GetCatalogAsync(ct);
        return Ok(new { version, champions });
    }
}
