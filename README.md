# Bravery

Sorteador em tempo real de campeões para o modo **Arena** do League of Legends. Suporta salas públicas por código com sincronização ao vivo via SignalR, desafios aleatórios, banlist compartilhada, rerolls e uma sala privada com placar persistido em PostgreSQL.

## Funcionalidades

- **Sessões públicas por código (`/sala/[code]`):** qualquer jogador pode criar uma sala, receber um código curto e compartilhar com o grupo. Os 3 slots começam como placeholders e são preenchidos automaticamente conforme cada pessoa entra ou sai.
- **Roleta sincronizada ao vivo (SignalR):** todos os participantes assistem ao mesmo giro, resultados, rerolls, filtros e modo foco em tempo real via WebSockets.
- **Sala privada com histórico (`/privada`):** acesso protegido por senha (HMAC-SHA256) com jogadores fixos e registro de partidas (1º, 2º, 3º, 4º lugar ou Derrota, com observação opcional), winrate e histórico salvo no PostgreSQL.
- **Catálogo atualizado da Riot:** busca automática da versão e lista de campeões em `pt_BR` direto do Data Dragon (cache de 1 hora), com proxy cacheado de imagens em `/api/ddragon-img`.
- **Desafios aleatórios:** regras de gameplay (Só Corpo a Corpo, Só à Distância, Zero Mana, classes específicas) e desafios por letra inicial (`A`, `B`, `C`, `G`, `J`, `K`, `L`, `M`, `N`, `R`, `S`, `T`, `V`, `Z`) que travam os filtros automaticamente.
- **Filtros e Banlist:** exclusão de classes ou campeões individuais, com exportação e importação da lista.
- **Atalho de Build:** link direto em cada campeão para a página de build do modo Arena no OP.GG (`pt_BR`).
- **Áudio sintetizado:** efeitos sonoros gerados no navegador via Web Audio API, sem arquivos estáticos.

## Arquitetura (Monorepo)

```text
.
├── src/                        # Frontend Next.js 16 (Feature-Sliced Design)
│   ├── app/                    # App Router (/, /sala/[code], /privada, proxy de imagens)
│   ├── views/                  # Composição de páginas (arena, session-room)
│   ├── widgets/                # Blocos compostos (header, palco, histórico)
│   ├── features/               # Interações (lobby, roleta, filtros, desafios, auth, registro)
│   ├── entities/               # Modelos de domínio (champion, challenge, player, match, session)
│   └── shared/                 # Infra compartilhada (cliente SignalR, áudio, storage)
└── backend/                    # Backend ASP.NET Core (.NET 10)
    ├── LolArena.Api/
    │   ├── Controllers/        # REST API (sessions, matches, champions, auth, health)
    │   ├── Hubs/               # ArenaHub (SignalR em /hubs/arena)
    │   ├── Services/           # Regras de negócio, sorteio, desafios, Data Dragon e auth
    │   ├── Repositories/       # EF Core + PostgreSQL (Npgsql) e store em memória das sessões
    │   ├── Interfaces/         # Contratos de services e repositories
    │   ├── Models/             # Entidades de domínio
    │   ├── DTOs/               # Contratos de entrada/saída
    │   └── Dockerfile          # Build multi-stage para deploy em container (Render)
    └── LolArena.Api.Tests/     # Testes unitários em xUnit
```

## Stack

- **Frontend:** Next.js 16 (App Router + Turbopack), React 19, TypeScript, Tailwind CSS v4, `@microsoft/signalr`, Lucide Icons
- **Backend:** C# / .NET 10, ASP.NET Core Web API, SignalR, Entity Framework Core + Npgsql
- **Banco de Dados:** PostgreSQL (Neon)
- **Deploy:** Vercel (frontend) + Render com Docker (backend)

## Rodando localmente

### 1. Backend (.NET 10)

```bash
cd backend/LolArena.Api
dotnet run
```

Por padrão a API sobe em `http://localhost:5296` (ou na porta definida em `Properties/launchSettings.json`). Sem `DATABASE_URL` configurada, o histórico usa automaticamente um repositório em memória para facilitar testes locais.

Para rodar os testes unitários:

```bash
cd backend/LolArena.Api.Tests
dotnet test
```

### 2. Frontend (Next.js)

Crie um arquivo `.env.local` na raiz:

```env
NEXT_PUBLIC_API_URL=http://localhost:5296
```

Em seguida instale e rode:

```bash
npm install
npm run dev
```

Acesse `http://localhost:3000`.

## Variáveis de Ambiente (Produção)

### Backend (Render)

| Variável | Descrição |
| --- | --- |
| `DATABASE_URL` | Connection string PostgreSQL (aceita URI `postgresql://...` do Neon/Supabase ou formato Npgsql) |
| `APP_PASSWORD` | Senha de acesso à sala privada (`/privada`) |
| `AUTH_SECRET` | Chave secreta usada na assinatura HMAC-SHA256 do token |
| `PORT` | Injetada automaticamente pelo Render (padrão `10000`) |

Configurações no Render:
- **Root Directory:** `backend/LolArena.Api`
- **Runtime:** `Docker`
- **Health Check Path:** `/api/health`

### Frontend (Vercel)

| Variável | Descrição |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | URL pública da API no Render (sem barra no final) |
