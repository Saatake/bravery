namespace LolArena.Api.Models;

// Define se a sessao e uma sala publica temporaria ou a sala fixa dos amigos
public enum SessionMode
{
    Public = 0,
    PrivateFriends = 1
}

// Resultado final registrado para uma partida na sala privada
public enum MatchOutcome
{
    First = 1,
    Second = 2,
    Third = 3,
    Fourth = 4,
    Top4 = 5,
    Loss = 6
}
