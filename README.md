# Arena Sorteador (LoL 3v3) — Kim, Edinho & João Pedro

Sorteador dramático de campeões para o modo **Arena** do League of Legends, com tema Hextech, roleta animada com efeitos sonoros, rerolls individuais, filtro por classe e lista de campeões banidos.

## Funcionalidades
- **Acesso protegido por senha** (`APP_PASSWORD`) com cookie HTTP-only de 30 dias.
- **Campeões sempre atualizados** direto do Data Dragon oficial da Riot Games (com nomes, títulos e artes em `pt_BR`).
- **Trio fixo:** **Kim**, **Edinho** e **João Pedro** — sorteie **os 3 de uma vez** (com revelação dramática em sequência e sem repetir campeões) ou sorteie **só um jogador** individualmente.
- **Rerolls:** 2 rerolls por partida para cada jogador (sem repetir os campeões dos amigos nem o campeão trocado).
- **Filtros & Banlist:** remova classes inteiras (ex: Suporte, Tanque) ou campeões específicos. Salvo automaticamente no navegador, com botão para copiar/importar a lista entre amigos.

## Como subir na Vercel
1. Importe este repositório na [Vercel](https://vercel.com/new).
2. Em **Environment Variables**, adicione:
   - `APP_PASSWORD` = a senha que você quer usar com seus amigos (padrão local: `arena2026`).
   - `AUTH_SECRET` = qualquer texto aleatório para assinar o cookie de sessão.
3. Clique em **Deploy** e compartilhe o link!

## Rodar localmente
```bash
npm install
npm run dev
```
Acesse `http://localhost:3000` (senha padrão local: `arena2026`).
