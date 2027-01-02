# Inteligencia Organica & Critica do Projeto
<!-- Teto rigoroso: 70 linhas | Sem elogios vazios; atualize com sinais reais via handoff ou @project-pulse -->

## 1. Coerencia Produto x Codigo
- Reposicionamento visual ficou muito mais claro apos v4.4: Home sem ruído (`Tarefas de hoje` + check-in ao lado da Meta + `+` so treino do dia), conta centralizando `Notificacoes`/`Ajustes`/`Progresso`/`Habitos`, `Eu` como vitrine social e `Turma` como caixa de conversas em fios.

## 2. Pontos Cegos & Friccoes Silenciosas
- **Gap na rede de amigos do perfil `Eu`:** `getSocialFeedAndRankingSnapshot()` (`src/actions/areia-social.ts`) filtra `posts` apenas por `teamIds` ou `userId === user.id`, sem incluir posts `visibility = "followers"` de atletas seguidos na tabela `follows`. Quem segue amigos fora de um grupo nao ve as publicacoes/jogos deles na comunidade.
- **Codigo morto provavel pos-v4.3/v4.4:** `src/components/navigation/notification-bell.tsx`, `src/components/areia/turma-feed-tab.tsx` e `src/components/areia/turma-resenha-tab.tsx` ficaram provavelmente sem consumidores e devem ser verificados/podados.
- **Expectativa de tempo real na `Turma`:** UI estilo WhatsApp + Slack/Threads eleva expectativa de mensagens instantaneas; hoje `TurmaThreadRoom` depende de refresh manual ou envio.
- **Limites de linhas proximos do teto (350L):** `src/actions/search.ts` (~338L), `src/actions/areia-plan.ts` (~326L) e `src/actions/areia-social.ts` (~321L) exigem extracao para helpers antes de novas features.
- **Escala de midia:** fotos em `posts.media_urls` usam data URL JPEG comprimido (<=360KB) no Postgres; migrar para Object Storage se volume de posts crescer no beta.

## 3. Trade-offs & Dissonancias Abertas
- Zero DDL destrutivo mantido: `home_habits` reutiliza `notification_preferences` (`channelInApp`), e `Turma`/`Eu` reutilizam `posts`, `comments`, `reactions`, `teams` e `follows`.
- Dores especificas (11 regioes) permanecem 100% opcionais e privadas mesmo com a expansao social do perfil `Eu` e da `Turma`.

## 4. Alavancas 80/20 (Maior Retorno Agora)
1. Incluir `follows` (`visibility = "followers"`) na query de `feedPosts` em `src/actions/areia-social.ts` (com extracao de helper para respeitar teto 350L).
2. Podar componentes orfaos (`notification-bell.tsx`, `turma-feed-tab.tsx`, `turma-resenha-tab.tsx`) e validar build verde.
3. Conectar `selectDailyAutoNotification` ao cron `/api/notifications/daily-digest` com trava de 1 envio diario persistido.

## 5. Pulso Atual
- **Coesao/Modularidade:** Excelente na camada v4.4 (`ERRORS=0 | WARNS=0`), mas actions `search.ts`, `areia-plan.ts` e `areia-social.ts` estao perto de 350L.
- **Risco Principal:** Usuario seguir amigos, postar resultados marcados como `followers` e a comunidade do perfil `Eu` parecer vazia para os seguidores fora de grupos.
