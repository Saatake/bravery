# Bravery — LoL Arena Roulette

Sorteador de campeões para o modo **Arena** do League of Legends, com roleta animada estilo Hextech, efeitos sonoros, modo foco individual, rerolls, desafios aleatórios com trava nos filtros, placar de partidas e sincronização ao vivo entre jogadores.

## Funcionalidades
- **Acesso protegido por senha** (`APP_PASSWORD`) com sessão em cookie HTTP-only (30 dias).
- **Campeões sempre atualizados** direto do **Data Dragon** oficial da Riot Games (`pt_BR`, sem precisar de API Key).
- **Sorteio em trio ou individual (Modo Foco):** sorteie os 3 jogadores de uma vez (sem repetir campeões) ou foque em um único jogador na tela.
- **Rerolls:** 2 rerolls por partida para cada jogador, sem repetir os campeões atuais nem o campeão trocado.
- **Desafios Aleatórios:** ativa regras aleatórias para a rodada (ex: *Só Corpo a Corpo*, *Só à Distância*, *Zero Mana*, *Muralha de Tanques*, *Zero Frontline*, etc.) que travam automaticamente os campeões fora da regra nos filtros.
- **Filtros & Banlist:** exclua classes inteiras ou campeões específicos, com suporte a copiar/importar a lista.
- **Atalho de Build Arena:** botão direto no card de cada campeão para abrir as melhores cartas (Aprimoramentos) e itens no **OP.GG Arena**.
- **Placar & Histórico:** registre em 1 clique **1º Lugar**, **Top 4** ou **Derrota** (com observação opcional) e acompanhe Winrate e sequência de vitórias.
- **Sala Ao Vivo (Upstash Redis na Vercel):** quando conectado a um banco Redis na Vercel, roletas, desafios, banlist e placar sincronizam em tempo real entre todos os participantes. Sem banco configurado, funciona salvo localmente no navegador (`localStorage`).

## Deploy na Vercel
1. Importe este repositório na [Vercel](https://vercel.com/new).
2. Em **Settings -> Environment Variables**, configure:
   - `APP_PASSWORD` — senha para acessar a sala *(padrão local: `arena2026`)*.
   - `AUTH_SECRET` — texto aleatório para assinar o cookie de sessão.
3. *(Opcional, gratuito)* Na aba **Storage** do projeto na Vercel, conecte um banco **Upstash for Redis** para ativar a sincronização ao vivo na nuvem.
4. Faça o **Deploy** (ou **Redeploy** após alterar variáveis de ambiente).

## Rodar localmente
```bash
npm install
npm run dev
```
Acesse `http://localhost:3000` (senha padrão local: `arena2026`).
