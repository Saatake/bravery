# Arena Sorteador (LoL 3v3) — Kim, Edinho & João Pedro

Sorteador dramático de campeões para o modo **Arena** do League of Legends, com tema Hextech, roleta animada com efeitos sonoros, rerolls individuais, filtro por classe, lista de campeões banidos e **Placar + Histórico de Partidas**.

## Funcionalidades
- **Acesso protegido por senha** (`APP_PASSWORD`) com cookie HTTP-only de 30 dias.
- **Campeões sempre atualizados** direto do Data Dragon oficial da Riot Games (com nomes, títulos e artes em `pt_BR`, sem precisar de API Key).
- **Trio fixo:** **Kim**, **Edinho** e **João Pedro** — sorteie **os 3 de uma vez** (com revelação dramática em sequência e sem repetir campeões) ou sorteie **só um jogador** individualmente.
- **Rerolls:** 2 rerolls por partida para cada jogador (sem repetir os campeões dos amigos nem o campeão trocado).
- **Placar & Histórico do Trio:** registre em 1 clique se a partida foi **1º Lugar**, **Top 4** ou **Derrota** (com observação opcional), veja Winrate, Sequência de vitórias e o histórico completo.
- **Filtros & Banlist:** remova classes inteiras (ex: Suporte, Tanque) ou campeões específicos.
- **Sincronização na nuvem opcional (grátis):** conecte um banco **Upstash Redis** na aba **Storage** da Vercel para sincronizar o placar, histórico e banlist entre os 3 amigos automaticamente. Sem Redis configurado, funciona normalmente salvo no navegador (`localStorage`).

## Como subir na Vercel
1. Importe este repositório na [Vercel](https://vercel.com/new).
2. Em **Environment Variables**, adicione:
   - `APP_PASSWORD` = a senha que você quer usar com seus amigos (padrão local: `arena2026`).
   - `AUTH_SECRET` = qualquer texto aleatório para assinar o cookie de sessão.
3. *(Opcional, grátis)* Na aba **Storage** do projeto na Vercel, clique em **Create Database -> Upstash Redis** e conecte ao projeto — a Vercel injeta `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN` automaticamente e o placar + banlist passam a sincronizar pra todo mundo!
4. Clique em **Deploy** e compartilhe o link!

## Rodar localmente
```bash
npm install
npm run dev
```
Acesse `http://localhost:3000` (senha padrão local: `arena2026`).
