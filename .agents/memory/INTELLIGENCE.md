# Inteligencia Organica & Critica do Projeto
<!-- Teto rigoroso: 70 linhas | Sem elogios vazios; atualize com sinais reais via handoff ou @project-pulse -->

## 1. Coerencia Produto x Codigo
- Equilibrio solido entre simplicidade de 4 abas (Selye Areia) e motor nativo (fichas reais, habitos diarios, streak anual e check-in completo sem rigidez excessiva). Plano e fichas agora compartilham fonte unica bidirecional no backend.

## 2. Pontos Cegos & Friccoes Silenciosas
- **Dupla superficie de execucao em Hoje:** checklist (`plan_daily_checkins` com `ficha_<id>`) e `WorkoutRunner` (`workout_sessions`) ainda nao sincronizam marcacao de exercicio concluido entre si; concluir series na ficha nao preenche a barra do checklist automaticamente.
- **Codigo morto provavel:** `src/components/navigation/notification-bell.tsx` foi removido de `Navbar` e `MobileTopBar`; conferir se resta algum import antes de deletar.
- **Teto de linhas em `src/actions/areia-plan.ts` (~337L/350L):** qualquer nova logica de plano deve ir para helpers (`areia-routines-helper.ts` ou novo modulo).
- **Assimetria desktop x mobile:** botao `+` mobile inicia fichas em 1 toque (`startWorkout`), enquanto desktop usa `QuickActivityLauncher`.
- **Escala de midia e chat:** `posts.media_urls` usa data URL JPEG comprimido (<=360KB) no Postgres e `Resenha` depende de refresh manual (sem SSE/WebSocket).
- **Warnings pre-existentes:** 3 `SLOP-003` (`any`) em `src/components/network/athlete-profile-view.tsx` (linhas 27, 224, 257).

## 3. Trade-offs & Dissonancias Abertas
- Zero DDL destrutivo mantido: `activity_consistency`, `areia_v1` e `group_chat` reaproveitam as 51 tabelas existentes (`planning_goals`, `body_metrics`, `posts`, `comments`, `streaks`).
- Dores especificas (11 regioes) permanecem 100% opcionais e privadas mesmo com a expansao social da Turma.

## 4. Alavancas 80/20 (Maior Retorno Agora)
1. Unificar conclusao de exercicios entre `WorkoutRunner` e checklist `ficha_<id>` em Hoje (elimina atrito de "marcar duas vezes").
2. Conectar push automatico diario 1/dia (`selectDailyAutoNotification`) ao cron `/api/notifications/daily-digest` e validar em iOS/Android.
3. Podar `notification-bell.tsx` se sem consumidores e validar share externo (Card PNG) em dispositivos reais.

## 5. Pulso Atual
- **Coesao/Modularidade:** Modulos novos dentro dos tetos anti-slop (`areia-plan.ts` perto do limite em ~337L).
- **Risco Principal:** Friccao cognitiva em **Hoje** se o usuario completar a ficha no `WorkoutRunner` e vir a barra do checklist ainda em `0/N`.
