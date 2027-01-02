# Memoria de Medio Prazo (Ciclo, Sprints & Dividas)
<!-- Teto rigoroso: 60 linhas | Poda obrigatoria: mantenha apenas os ultimos 5-8 marcos -->

## 1. Foco do Ciclo Atual
- Validacao mobile/localhost da release v4.4 (commit `50b2b2a`), inclusao de posts de amigos seguidos (`follows`) no feed do perfil `Eu`, poda de componentes orfaos e ativacao do cron push diario 1/dia.

## 2. Marcos e Sprints Concluidos Recentemente
- [Jan 2027 - v4.4 | commit `50b2b2a`] Home limpa (`Treino e fichas` oculto; `WorkoutRunner` so em sessao ativa), botao `+` apenas treino do dia, widget de ritmo com **Tarefas de hoje** (`daily-tasks.ts`), check-in intuitivo ao lado da Meta, `DailyHabitsWidget` opcional no Manage Account, **`Progresso`** no Manage Account (`AccountProgressPanel`), **`Eu`** estilo perfil do Facebook (`EuProfileFeed`, partidas e babas compartilhaveis) e **`Turma`** estilo WhatsApp + fios Slack/X/Threads (`TurmaThreadRoom`). Verificado: 164/164 testes, `ERRORS=0 | WARNS=0`.
- [Jan 2027 - v4.2/v4.3 | commit `4667316`] Checklist progressivo sem icone estrela; notificacoes push-only movidas para o avatar (`Notificacoes` + pontinho via `selye:notifications-updated`); contador limpo de dias ativos no topo; widget de ritmo colapsavel (`Reduzir`/`Expandir` + `Fechar treino`); Diario de jogos com amigos + modo Baba/Rachao; Ajustes/Habitos no Manage Account; header de Plano (`Seu plano` + `para {meta}`) e alinhamento bidirecional Plano <-> Fichas.
- [Jan 2027 - v4.1] Retorno do check-in diario completo ("Pronto pro game?", 4 dimensoes 1-5 + 11 regioes de dor opcionais/privadas), `AnnualStreakCard` (`X/365` + heatmap 84d + `syncUserStreakFromActivity`) e plano customizavel por atleta.
- [Jan 2027 - v4.0] Reposicionamento Selye Areia em 4 abas, calendario de campeonato, dupla fechada, Mural do CT e salto em video (`g·t²/8`).

## 3. Dividas Tecnicas Abertas (Priorizadas)
- Incluir posts de amigos seguidos (`follows`, `visibility = "followers"`) na query de `feedPosts` em `src/actions/areia-social.ts`.
- Conferir imports e podar componentes possivelmente orfaos: `src/components/navigation/notification-bell.tsx`, `src/components/areia/turma-feed-tab.tsx` e `src/components/areia/turma-resenha-tab.tsx`.
- Conectar `selectDailyAutoNotification` ao cron `/api/notifications/daily-digest` com controle de 1 envio diario persistido.
- Validacao manual em iPhone e Android: Home/check-in, `+` treino do dia, `Eu`, `Turma`, salto por video e share nativo de card PNG.
- Real-time leve (SSE/polling) opcional em `TurmaThreadRoom` (hoje com refresh manual/envio).
- Migrar midias de posts (hoje JPEG comprimido data URL <=360KB) para Object Storage se volume crescer no beta.

## 4. Licoes Aprendidas & Bugs Recorrentes Resolvidos
- `getDayOfYear(date)` em `src/core/editorial/daily-quotes.ts` retorna `{ dayOfYear, totalDaysInYear, year }`, nao numero primitivo.
- `agy-audit` e `agy-skeleton` sao funcoes PowerShell: executar direto (nunca dentro de `agy-run`).
- Next.js 16 com `cacheComponents: true` exige `export const instant = false` + `<Suspense>` + `await connection()` em paginas dinamicas.
- `HealthyHabitsSnapshot` expoe `.habits` (nao `.activeHabits`).
- `agy-audit` exige zero `catch` vazio e teto de 350L para `.ts` de logica.
