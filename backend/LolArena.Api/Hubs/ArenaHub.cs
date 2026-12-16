using LolArena.Api.DTOs;
using LolArena.Api.Interfaces;
using LolArena.Api.Models;
using Microsoft.AspNetCore.SignalR;

namespace LolArena.Api.Hubs;

// Hub SignalR responsavel pela sincronizacao em tempo real de todas as salas (publicas e privada)
public sealed class ArenaHub : Hub
{
    private readonly ISessionService _sessions;
    private readonly IAuthService _auth;

    public ArenaHub(ISessionService sessions, IAuthService auth)
    {
        _sessions = sessions;
        _auth = auth;
    }

    // Entra no grupo SignalR da sala e aloca o jogador no primeiro slot disponivel (em salas publicas)
    public async Task<SessionRoomDto> JoinSession(string code, string? playerName, string? authToken = null)
    {
        var normalized = code.Trim().ToUpperInvariant();

        if (normalized == SessionRoom.PrivateFriendsCode && !_auth.VerifySessionToken(authToken))
        {
            throw new HubException("Acesso nao autorizado para a sala privada.");
        }

        var room = _sessions.JoinSlot(normalized, Context.ConnectionId, playerName);
        await Groups.AddToGroupAsync(Context.ConnectionId, room.Code);
        await Clients.Group(room.Code).SendAsync("RoomUpdated", room);
        return room;
    }

    public async Task RollAll(string code)
    {
        var room = await _sessions.RollAllAsync(code, Context.ConnectionId);
        await Clients.Group(room.Code).SendAsync("RoomUpdated", room);
    }

    public async Task RollSolo(string code, string slotId, bool isReroll)
    {
        var room = await _sessions.RollSoloAsync(code, slotId, isReroll, Context.ConnectionId);
        await Clients.Group(room.Code).SendAsync("RoomUpdated", room);
    }

    public async Task UpdateFilters(string code, BanlistFilterDto filters)
    {
        var room = _sessions.UpdateFilters(code, filters);
        await Clients.Group(room.Code).SendAsync("RoomUpdated", room);
    }

    public async Task SetChallenge(string code, string? challengeId)
    {
        var room = _sessions.SetChallenge(code, challengeId);
        await Clients.Group(room.Code).SendAsync("RoomUpdated", room);
    }

    public async Task ShuffleChallenge(string code)
    {
        var room = _sessions.ShuffleChallenge(code);
        await Clients.Group(room.Code).SendAsync("RoomUpdated", room);
    }

    public async Task SetFocusedSlot(string code, string? slotId)
    {
        var room = _sessions.SetFocusedSlot(code, slotId);
        await Clients.Group(room.Code).SendAsync("RoomUpdated", room);
    }

    public async Task ClearTable(string code)
    {
        var room = _sessions.ClearTable(code);
        await Clients.Group(room.Code).SendAsync("RoomUpdated", room);
    }

    // Quando o jogador fecha a aba ou perde conexao, libera o slot para voltar ao placeholder
    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        var left = _sessions.LeaveByConnection(Context.ConnectionId);
        if (left is not null)
        {
            await Clients.Group(left.Value.Code).SendAsync("RoomUpdated", left.Value.Room);
        }

        await base.OnDisconnectedAsync(exception);
    }
}
