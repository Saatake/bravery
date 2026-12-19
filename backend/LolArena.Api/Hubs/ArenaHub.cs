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

        if (normalized == SessionRoom.PrivateFriendsCode)
        {
            if (!_auth.VerifySessionToken(authToken))
            {
                throw new HubException("Acesso nao autorizado para a sala privada.");
            }
            Context.Items["PrivateAuthed"] = true;
        }

        var room = _sessions.JoinSlot(normalized, Context.ConnectionId, playerName);
        await Groups.AddToGroupAsync(Context.ConnectionId, room.Code);
        await Clients.Group(room.Code).SendAsync("RoomUpdated", room);
        return room;
    }

    public async Task RollAll(string code)
    {
        EnsureAuthorizedForRoom(code);
        var room = await _sessions.RollAllAsync(code, Context.ConnectionId);
        await Clients.Group(room.Code).SendAsync("RoomUpdated", room);
    }

    public async Task RollSolo(string code, string slotId, bool isReroll)
    {
        EnsureAuthorizedForRoom(code);
        var room = await _sessions.RollSoloAsync(code, slotId, isReroll, Context.ConnectionId);
        await Clients.Group(room.Code).SendAsync("RoomUpdated", room);
    }

    public async Task UpdateFilters(string code, BanlistFilterDto filters)
    {
        EnsureAuthorizedForRoom(code);
        var room = _sessions.UpdateFilters(code, filters);
        await Clients.Group(room.Code).SendAsync("RoomUpdated", room);
    }

    public async Task SetChallenge(string code, string? challengeId)
    {
        EnsureAuthorizedForRoom(code);
        var room = _sessions.SetChallenge(code, challengeId);
        await Clients.Group(room.Code).SendAsync("RoomUpdated", room);
    }

    public async Task ShuffleChallenge(string code)
    {
        EnsureAuthorizedForRoom(code);
        var room = _sessions.ShuffleChallenge(code);
        await Clients.Group(room.Code).SendAsync("RoomUpdated", room);
    }

    public async Task SetFocusedSlot(string code, string? slotId)
    {
        EnsureAuthorizedForRoom(code);
        var room = _sessions.SetFocusedSlot(code, slotId);
        await Clients.Group(room.Code).SendAsync("RoomUpdated", room);
    }

    public async Task ClaimChairChampion(string code, string championId, string? slotId = null)
    {
        EnsureAuthorizedForRoom(code);
        var room = _sessions.ClaimChairChampion(code, championId, Context.ConnectionId, slotId);
        await Clients.Group(room.Code).SendAsync("RoomUpdated", room);
    }

    public async Task AssignDictatorChampion(
        string code,
        string championId,
        string targetSlotId,
        string? dictatorSlotId = null)
    {
        EnsureAuthorizedForRoom(code);
        var room = _sessions.AssignDictatorChampion(code, championId, targetSlotId, Context.ConnectionId, dictatorSlotId);
        await Clients.Group(room.Code).SendAsync("RoomUpdated", room);
    }

    public async Task ClaimSlot(string code, string slotId)
    {
        EnsureAuthorizedForRoom(code);
        var room = _sessions.ClaimSlot(code, slotId, Context.ConnectionId);
        await Clients.Group(room.Code).SendAsync("RoomUpdated", room);
    }

    public async Task ReleaseSlot(string code)
    {
        EnsureAuthorizedForRoom(code);
        var room = _sessions.ReleaseSlot(code, Context.ConnectionId);
        await Clients.Group(room.Code).SendAsync("RoomUpdated", room);
    }

    public async Task ClearTable(string code)
    {
        EnsureAuthorizedForRoom(code);
        var room = _sessions.ClearTable(code);
        await Clients.Group(room.Code).SendAsync("RoomUpdated", room);
    }

    private void EnsureAuthorizedForRoom(string code)
    {
        if (code.Trim().Equals(SessionRoom.PrivateFriendsCode, StringComparison.OrdinalIgnoreCase)
            && Context.Items["PrivateAuthed"] is not true)
        {
            throw new HubException("Acesso nao autorizado para a sala privada.");
        }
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
