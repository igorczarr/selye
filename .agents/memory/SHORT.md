# Memoria de Curto Prazo (Fluxo Imediato)
<!-- Teto rigoroso: 40 linhas | Sobrescreva a cada handoff -->

## Foco Atual
- Release v4.4 publicada em `origin/main` (`50b2b2a`). Proximo ciclo: validar em localhost/mobile, corrigir visibilidade de posts de amigos seguidos (`follows`) no perfil `Eu` e podar arquivos orfaos.

## Concluido na Ultima Sessao
- **Home (`Hoje`):** `Treino e fichas` oculto (`WorkoutRunner` so em sessao ativa); check-in intuitivo (`Fazer check-in` / `Check-in feito`) ao lado da Meta; widget de ritmo agora lista **Tarefas de hoje** (`daily-tasks.ts`, TDD 164/164); `DailyHabitsWidget` opcional via Manage Account.
- **Botao `+`:** exibe **apenas o treino do dia** (`todayWorkout`) para iniciar em 1 toque via `startWorkout`.
- **Manage Account (`SelyeUserButton`):** adicionada aba **`Progresso`** (`AccountProgressPanel`); aba **`Habitos`** ganhou toggle **"Mostrar lista de habitos na tela Hoje"** (padrao oculto).
- **`Eu` (`/perfil`):** estilo **perfil do Facebook** (capa, avatar, stats, compositor, parcerias, timeline da comunidade, `Publicacoes | Jogos | Parcerias`; Partida e Baba compartilhaveis).
- **`Turma` (`/turma`):** lista estilo **WhatsApp** abrindo fios estilo **Slack / X / Threads** (`TurmaThreadRoom` com reacoes e respostas encadeadas).
- **Git:** commit `50b2b2a` (`29 files changed, +2138 / -615`) enviado para `origin/main` (`4667316..50b2b2a`).

## Arquivos em Jogo
- `src/core/areia/{daily-tasks,daily-tasks.test}.ts`
- `src/actions/{areia-types,areia-settings,areia-plan,areia-eu,areia-social-types,areia-social,search}.ts`
- `src/components/areia/{account-progress-panel,account-habits-panel,pronto-pro-game-checkin,areia-hoje-view,games-diary-tab,eu-profile-feed,areia-eu-view,turma-thread-room,areia-turma-view}.tsx`
- `src/components/navigation/{selye-user-button,mobile-top-bar,navbar}.tsx`, `src/app/perfil/page.tsx`

## Status de Verificacao
- `agy-run "npm test"` -> **164/164** (40 suites, 0 falhas).
- `agy-run "npx tsc --noEmit"` -> **exit 0** (0 erros).
- `agy-audit --changed --strict` -> **`ERRORS=0 | WARNS=0` (`[PASS]`)**.
- `agy-run "npm run build"` -> **Compiled successfully in 4.7s**.
- `agy-skeleton` -> `.agents/CODE_SKELETON.md` atualizado (282 arquivos).

## Proximo Passo Atomico
- Testar v4.4 em localhost/mobile e alinhar no `/grill-me`: incluir `follows` no feed de `Eu` + podar orfaos (`notification-bell.tsx`, `turma-feed-tab.tsx`, `turma-resenha-tab.tsx`) + ativar cron push diario.
