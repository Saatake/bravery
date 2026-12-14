# Arena Sorteador — LoL (Kim, Edinho & João Pedro)

Sorteador dramático de campeões para o modo **Arena** do League of Legends, feito para jogar em trio com roleta animada estilo Hextech, efeitos sonoros, modo foco individual, rerolls, banlist personalizada e placar de partidas.

## Funcionalidades
- **Acesso protegido por senha** (`APP_PASSWORD`) com sessão em cookie HTTP-only (30 dias).
- **Campeões sempre atualizados** direto do **Data Dragon** oficial da Riot Games (`pt_BR`, sem precisar de API Key).
- **Sorteio em trio ou individual (Modo Foco):**
  - **Sortear os 3:** gira as roletas de **Kim**, **Edinho** e **João Pedro** com travamento em sequência e sem repetir campeões.
  - **Só o Kim / Só o Edinho / Só o João Pedro:** entra em **Modo Foco** centralizado no jogador sorteado, com botão rápido para voltar aos 3.
- **Rerolls:** 2 rerolls por partida para cada jogador (sem repetir campeões dos amigos nem o campeão trocado).
- **Filtros & Banlist:** exclua classes inteiras (ex: Suporte, Tanque) ou campeões específicos, com opção de copiar/importar a lista entre amigos.
- **Placar & Histórico do Trio:** registre em 1 clique **1º Lugar**, **Top 4** ou **Derrota** (com observação opcional), acompanhe Winrate, Sequência de vitórias e o histórico completo.
- **Sincronização na nuvem opcional (grátis):** conecte um banco **Upstash Redis** na aba **Storage** da Vercel para sincronizar Placar, Histórico e Banlist entre todos. Sem Redis configurado, funciona automaticamente salvo no navegador (`localStorage`).

## Como subir na Vercel
1. Importe este repositório na [Vercel](https://vercel.com/new).
2. Em **Environment Variables**, configure:
   - `APP_PASSWORD` — senha compartilhada para entrar no site *(padrão local: `arena2026`)*.
   - `AUTH_SECRET` — qualquer texto aleatório para assinar o cookie de sessão.
3. *(Opcional, grátis)* Na aba **Storage** do projeto na Vercel, crie/conecte um banco **Upstash Redis** — a Vercel injeta `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN` automaticamente e o placar + banlist passam a sincronizar na nuvem.
4. Clique em **Deploy**.

## Rodar localmente
```bash
npm install
npm run dev
```
Abra `http://localhost:3000` (senha padrão local: `arena2026`).
