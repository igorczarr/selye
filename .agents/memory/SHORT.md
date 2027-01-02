# Memoria de Curto Prazo (Fluxo Imediato)
<!-- Teto rigoroso: 40 linhas | Sobrescreva a cada handoff -->

## Foco Atual
- Validar em localhost os ajustes v4.4 (Home limpa, botão `+` só treino do dia, `Eu` estilo Facebook, `Turma` WhatsApp + Threads, `Progresso` e `Hábitos` opcionais no Manage Account).

## Concluido na Ultima Sessao
- **Home (`Hoje`):** `Treino e fichas` oculto (`WorkoutRunner` só aparece em sessão ativa); check-in intuitivo (`Fazer check-in` / `Check-in feito`) ao lado da Meta; widget de ritmo agora lista **Tarefas de hoje** (`daily-tasks.ts`, TDD 164/164); `DailyHabitsWidget` opcional controlado no Manage Account.
- **Botão `+`:** exibe **apenas o treino do dia** (`todayWorkout`) para iniciar em 1 toque via `startWorkout`.
- **Manage Account (`SelyeUserButton`):** adicionada aba **`Progresso`** (`AccountProgressPanel`: streak anual, salto, histórico físico); aba **`Hábitos`** ganhou toggle **"Mostrar lista de hábitos na tela Hoje"** (default oculto).
- **Aba `Eu` (`/perfil`):** refeita estilo **perfil do Facebook** (capa, avatar, stats, compositor de publicações, faixa de parcerias, timeline da comunidade e abas `Publicações | Jogos | Parcerias`; `GamesDiaryTab` permite publicar tanto Partida quanto Baba).
- **Aba `Turma` (`/turma`):** lista estilo **WhatsApp** (busca, filtros, preview, contador) abrindo cada conversa em **fios estilo Slack / X / Threads** (`TurmaThreadRoom` com reações e respostas encadeadas).

## Arquivos em Jogo
- `src/core/areia/{daily-tasks,daily-tasks.test}.ts`
- `src/actions/{areia-types,areia-settings,areia-plan,areia-eu,areia-social-types,areia-social,search}.ts`
- `src/components/areia/{account-progress-panel,account-habits-panel,pronto-pro-game-checkin,areia-hoje-view,games-diary-tab,eu-profile-feed,areia-eu-view,turma-thread-room,areia-turma-view}.tsx`
- `src/components/navigation/{selye-user-button,mobile-top-bar,navbar}.tsx`, `src/app/perfil/page.tsx`

## Status de Verificacao
- Executando `npm test`, `npx tsc --noEmit`, `agy-audit --changed --strict`, `npm run build` e `agy-skeleton`.

## Proximo Passo Atomico
- Testar manualmente em localhost as 4 abas e o Manage Account após build verde.
