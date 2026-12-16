import * as signalR from "@microsoft/signalr";

// URL base do backend C# (.NET 10 + SignalR), configuravel via variavel de ambiente na Vercel
export function getBackendUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL || "";
  return raw.trim().replace(/\/+$/, "");
}

export function isBackendConfigured(): boolean {
  return getBackendUrl().length > 0;
}

// Cria a conexao SignalR com reconexao automatica para o hub da Arena
export function createArenaHubConnection(): signalR.HubConnection {
  const baseUrl = getBackendUrl();
  if (!baseUrl) {
    throw new Error("NEXT_PUBLIC_API_URL nao configurada.");
  }

  return new signalR.HubConnectionBuilder()
    .withUrl(`${baseUrl}/hubs/arena`)
    .withAutomaticReconnect([0, 1500, 3000, 5000])
    .configureLogging(signalR.LogLevel.Warning)
    .build();
}
