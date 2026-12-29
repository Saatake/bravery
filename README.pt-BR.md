<div align="center">

# Bravery — Sorteador para LoL Arena

**Roleta Hextech em tempo real para o modo Arena do League of Legends**  
Salas ao vivo via SignalR · Desafios e eventos surpresa · Banlist compartilhada · Placar em PostgreSQL

[English](README.md) | Português (BR)

<br/>

[![Demo ao Vivo](https://img.shields.io/badge/Demo%20ao%20Vivo-braverygg.vercel.app-C89B3C?style=flat&logo=vercel&logoColor=white)](https://braverygg.vercel.app)
[![CI](https://github.com/Saatake/bravery/actions/workflows/ci.yml/badge.svg)](https://github.com/Saatake/bravery/actions/workflows/ci.yml)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![.NET 10](https://img.shields.io/badge/.NET-10-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![SignalR](https://img.shields.io/badge/SignalR-Real--Time-0078D4)](https://learn.microsoft.com/aspnet/core/signalr/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

<br/>

![Demonstração da Roleta Hextech do Bravery](docs/demo.gif)

</div>

---

## Funcionalidades

- **Sessões públicas por código (`/sala/[code]`):** qualquer jogador pode criar uma sala, receber um código curto e compartilhar com o grupo. Os slots são preenchidos automaticamente conforme cada pessoa entra ou sai.
- **Roleta Hextech sincronizada ao vivo (SignalR):** todos os participantes assistem ao mesmo giro, resultados, rerolls, filtros e modo foco em tempo real via WebSockets.
- **Eventos surpresa e desafios aleatórios:** regras de gameplay (Só Corpo a Corpo, Só à Distância, Zero Mana, classes específicas, desafios por letra inicial) e eventos surpresa como **Build Forçada**, que sorteiam 6 itens travados automaticamente.
- **Filtros e Banlist compartilhada:** exclusão de classes ou campeões individuais, com exportação e importação da lista.
- **Sala privada com histórico (`/privada`):** acesso protegido por senha (HMAC-SHA256) com jogadores fixos, registro de partidas (1º–4º lugar ou Derrota), winrate e histórico persistido em PostgreSQL.
- **Catálogo atualizado da Riot:** busca automática da versão, campeões e itens em `pt_BR` direto do Data Dragon (cache de 1 hora), com proxy cacheado de imagens em `/api/ddragon-img`.
- **Atalho de Build:** link direto em cada campeão para a página de build do modo Arena no OP.GG (`pt_BR`).
- **Áudio sintetizado:** efeitos sonoros gerados no navegador via Web Audio API, sem arquivos estáticos.

---

## Stack

| Camada | Tecnologias |
| :--- | :--- |
| **Frontend** | Next.js 16 (App Router + Turbopack), React 19, TypeScript, Tailwind CSS v4, `@microsoft/signalr`, Lucide Icons |
| **Backend** | C# / .NET 10, ASP.NET Core Web API, SignalR, Entity Framework Core + Npgsql |
| **Banco de Dados** | PostgreSQL (Neon) — usa armazenamento em memória localmente quando `DATABASE_URL` não está definida |
| **Testes** | xUnit (`backend/LolArena.Api.Tests`) |
| **Deploy** | Vercel (Frontend) + Render com Docker multi-stage (Backend) |

---

## Arquitetura (Monorepo)

```text
.
├── src/                        # Frontend Next.js 16 (Feature-Sliced Design)
│   ├── app/                    # App Router (/, /sala/[code], /privada, proxies de imagem e dados)
│   ├── views/                  # Composição de páginas (arena, session-room)
│   ├── widgets/                # Blocos compostos (header, palco, histórico)
│   ├── features/               # Interações (lobby, roleta, filtros, desafios, auth, registro)
│   ├── entities/               # Modelos de domínio (champion, challenge, player, match, session)
│   └── shared/                 # Infra compartilhada (cliente SignalR, áudio, storage, UI)
└── backend/                    # Backend ASP.NET Core (.NET 10)
    ├── LolArena.Api/
    │   ├── Controllers/        # REST API (sessions, matches, champions, auth, health)
    │   ├── Hubs/               # ArenaHub (SignalR em /hubs/arena)
    │   ├── Services/           # Regras de negócio, sorteio, desafios, Data Dragon e auth
    │   ├── Repositories/       # EF Core + PostgreSQL e store em memória das sessões
    │   ├── Interfaces/         # Contratos de services e repositories
    │   ├── Models/ & DTOs/     # Entidades de domínio e contratos de entrada/saída
    │   └── Dockerfile          # Build multi-stage para deploy em container
    └── LolArena.Api.Tests/     # Testes unitários em xUnit
```

---

## Rodando localmente

### 1. Backend (.NET 10)

```bash
cd backend/LolArena.Api
dotnet run
```

Por padrão a API sobe em `http://localhost:5296`. Sem `DATABASE_URL` configurada, o histórico usa automaticamente um repositório em memória para facilitar testes locais.

Para rodar os testes unitários:

```bash
dotnet test backend/LolArena.Api.Tests/LolArena.Api.Tests.csproj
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

Acesse [http://localhost:3000](http://localhost:3000).

---

## Variáveis de Ambiente (Produção)

### Backend (Render)

| Variável | Descrição |
| :--- | :--- |
| `DATABASE_URL` | Connection string PostgreSQL (aceita URI `postgresql://...` ou formato Npgsql) |
| `APP_PASSWORD` | Senha de acesso à sala privada (`/privada`) |
| `AUTH_SECRET` | Chave secreta usada na assinatura HMAC-SHA256 do token |
| `PORT` | Injetada automaticamente pelo Render (padrão `10000`) |

### Frontend (Vercel)

| Variável | Descrição |
| :--- | :--- |
| `NEXT_PUBLIC_API_URL` | URL pública da API no Render (sem barra no final) |

---

## Licença

MIT — veja [LICENSE](LICENSE) para mais detalhes.