# Etapa 1: imagem com o SDK completo do .NET 10 para restaurar pacotes e compilar o projeto
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Copia apenas o .csproj primeiro para aproveitar o cache de camadas do Docker no dotnet restore
COPY LolArena.Api.csproj ./
RUN dotnet restore LolArena.Api.csproj

# Copia o restante do codigo fonte e gera o build otimizado de producao
COPY . ./
RUN dotnet publish LolArena.Api.csproj -c Release -o /app/publish /p:UseAppHost=false

# Etapa 2: imagem final enxuta contendo apenas o runtime do ASP.NET Core (sem SDK)
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

# Copia somente os arquivos publicados da etapa anterior
COPY --from=build /app/publish ./

# Porta padrao de fallback caso a plataforma nao injete a variavel PORT
ENV ASPNETCORE_ENVIRONMENT=Production
EXPOSE 10000

ENTRYPOINT ["dotnet", "LolArena.Api.dll"]
