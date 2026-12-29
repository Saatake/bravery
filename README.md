<div align="center">

# Bravery — LoL Arena Champion Randomizer

**Real-time Hextech roulette for League of Legends Arena mode**  
Live SignalR rooms · Random challenges & surprise events · Shared banlist · PostgreSQL match history

English | [Português (BR)](README.pt-BR.md)

<br/>

[![Live Demo](https://img.shields.io/badge/Live%20Demo-braverygg.vercel.app-C89B3C?style=flat&logo=vercel&logoColor=white)](https://braverygg.vercel.app)
[![CI](https://github.com/Saatake/bravery/actions/workflows/ci.yml/badge.svg)](https://github.com/Saatake/bravery/actions/workflows/ci.yml)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![.NET 10](https://img.shields.io/badge/.NET-10-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![SignalR](https://img.shields.io/badge/SignalR-Real--Time-0078D4)](https://learn.microsoft.com/aspnet/core/signalr/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

<br/>

![Bravery Hextech Roulette Demo](docs/demo.gif)

</div>

---

## Features

- **Real-Time Public Rooms (`/sala/[code]`):** Create a room, share a short join code, and watch player slots populate automatically as friends join or leave.
- **Synchronized Hextech Roulette (SignalR):** Every participant sees the exact same spin animation, champion reveal, rerolls, filters, and focus mode live over WebSockets.
- **Surprise Round Events & Random Challenges:** Gameplay rules (Melee Only, Ranged Only, Zero Mana, class locks, starting-letter challenges) plus surprise events like **Forced Build** that lock filters and roll full 6-item builds automatically.
- **Filters & Shared Banlist:** Exclude specific classes or individual champions, with JSON export/import support.
- **Private Room with Scoreboard (`/privada`):** Password-protected access (HMAC-SHA256) with fixed players, placement tracking (1st–4th or Defeat), winrate stats, and persistent PostgreSQL history.
- **Live Riot Data Dragon Catalog:** Automatically fetches the latest patch version, champion roster, and items from Riot's Data Dragon (1h cache) with a cached image proxy at `/api/ddragon-img`.
- **OP.GG Arena Shortcut:** One-click link on each rolled champion to its Arena build page on OP.GG.
- **Synthesized Audio:** Zero-asset Hextech sound effects generated natively in the browser via the Web Audio API.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 16 (App Router + Turbopack), React 19, TypeScript, Tailwind CSS v4, `@microsoft/signalr`, Lucide Icons |
| **Backend** | C# / .NET 10, ASP.NET Core Web API, SignalR, Entity Framework Core + Npgsql |
| **Database** | PostgreSQL (Neon) — falls back to in-memory storage locally when `DATABASE_URL` is unset |
| **Testing** | xUnit (`backend/LolArena.Api.Tests`) |
| **Deployment** | Vercel (Frontend) + Render with multi-stage Docker (Backend) |

---

## Monorepo Architecture

```text
.
├── src/                        # Next.js 16 Frontend (Feature-Sliced Design)
│   ├── app/                    # App Router (/, /sala/[code], /privada, image & data proxies)
│   ├── views/                  # Page compositions (arena, session-room)
│   ├── widgets/                # Composite UI blocks (header, stage, match history)
│   ├── features/               # User interactions (lobby, roulette, filters, challenges, auth)
│   ├── entities/               # Domain models (champion, challenge, player, match, session)
│   └── shared/                 # Shared infra (SignalR client, Web Audio, storage, UI)
└── backend/                    # ASP.NET Core Backend (.NET 10)
    ├── LolArena.Api/
    │   ├── Controllers/        # REST API (sessions, matches, champions, auth, health)
    │   ├── Hubs/               # ArenaHub (SignalR at /hubs/arena)
    │   ├── Services/           # Business rules, roulette, challenges, Data Dragon, auth
    │   ├── Repositories/       # EF Core + PostgreSQL & in-memory session store
    │   ├── Interfaces/         # Service & repository contracts
    │   ├── Models/ & DTOs/     # Domain entities & API contracts
    │   └── Dockerfile          # Multi-stage container build
    └── LolArena.Api.Tests/     # xUnit unit test suite
```

---

## Running Locally

### Prerequisites
- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- [Node.js 20+](https://nodejs.org/)

### 1. Start the Backend (.NET 10)

```bash
cd backend/LolArena.Api
dotnet run
```

The API listens on `http://localhost:5296` by default. Without `DATABASE_URL`, it automatically uses an in-memory repository so you can test locally with zero database setup.

Run unit tests:

```bash
dotnet test backend/LolArena.Api.Tests/LolArena.Api.Tests.csproj
```

### 2. Start the Frontend (Next.js)

Create a `.env.local` file in the repository root:

```env
NEXT_PUBLIC_API_URL=http://localhost:5296
```

Install dependencies and run the dev server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Environment Variables (Production)

### Backend (Render / Docker)

| Variable | Description |
| :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string (supports `postgresql://...` URI or Npgsql format) |
| `APP_PASSWORD` | Password for the private room (`/privada`) |
| `AUTH_SECRET` | Secret key used for HMAC-SHA256 token signing |
| `PORT` | Injected automatically by Render (default `10000`) |

### Frontend (Vercel)

| Variable | Description |
| :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Public URL of the deployed backend API (no trailing slash) |

---

## License

MIT — see [LICENSE](LICENSE) for details.