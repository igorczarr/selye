# Memoria de Medio Prazo (Ciclo, Sprints & Dividas)
<!-- Teto rigoroso: 60 linhas | Poda obrigatoria: mantenha apenas os ultimos 5-8 marcos -->

## 1. Foco do Ciclo Atual
- Validacao em dispositivos reais da release v4.3 (commit `4667316`), fechamento da sincronizacao checklist de Hoje <-> conclusao de series no `WorkoutRunner` e ativacao do cron push diario 1/dia.

## 2. Marcos e Sprints Concluidos Recentemente
- [Jan 2027 - v4.2/v4.3 | commit `4667316`] Checklist progressivo sem icone estrela; notificacoes push-only movidas para o avatar (`Notificacoes` + pontinho via `selye:notifications-updated`); contador limpo de dias ativos no topo; botao `+` com "Treino e fichas" (1 toque via `startWorkout`); widget de ritmo colapsavel (`Reduzir`/`Expandir` + `Fechar treino` + `Abrir ficha`); Diario de jogos com amigos + modo Baba/Rachao; Ajustes/Habitos no Manage Account; header de Plano (`Seu plano` + `para {meta}`) e alinhamento bidirecional Plano <-> Fichas (`dayRoutineMap` <-> `workout_templates.dayOfWeek`).
- [Jan 2027 - v4.1] Retorno do check-in diario completo ("Pronto pro game?", 4 dimensoes 1-5 + 11 regioes de dor opcionais/privadas), `WorkoutRunner` + `DailyHabitsWidget` em Hoje, `AnnualStreakCard` (`X/365` + heatmap 84d + `syncUserStreakFromActivity`), plano customizavel por atleta e Turma como rede social (Feed com foto/comentarios/share PNG, Resenha, Ranking semanal GymRats e Grupos de amigos).
- [Jan 2027 - v4.0] Reposicionamento Selye Areia em 4 abas, calendario de campeonato, dupla fechada, Mural do CT e salto em video (`g·t²/8`).

## 3. Dividas Tecnicas Abertas (Priorizadas)
- Unificar conclusao de exercicio entre `WorkoutRunner` (`workout_sessions`) e checklist `ficha_<id>` (`plan_daily_checkins`) em Hoje.
- Verificar e podar codigo morto: `src/components/navigation/notification-bell.tsx` (removido de `Navbar` e `MobileTopBar`).
- Conectar `selectDailyAutoNotification` ao cron `/api/notifications/daily-digest` com controle de 1 envio diario persistido.
- Validacao manual em iPhone e Android da precisao do salto por video e do compartilhamento nativo de card PNG.
- Real-time via SSE/polling leve opcional na aba **Resenha** (hoje com botao de atualizar).
- Migrar midias de posts (hoje JPEG comprimido data URL <=360KB) para Object Storage se volume crescer no beta.

## 4. Licoes Aprendidas & Bugs Recorrentes Resolvidos
- `getDayOfYear(date)` em `src/core/editorial/daily-quotes.ts` retorna `{ dayOfYear, totalDaysInYear, year }`, nao numero primitivo.
- `agy-audit` e `agy-skeleton` sao funcoes PowerShell: executar direto (nunca dentro de `agy-run`).
- Next.js 16 com `cacheComponents: true` exige `export const instant = false` + `<Suspense>` + `await connection()` em paginas dinamicas.
- `agy-audit` exige zero `catch` vazio e teto de 350L para `.ts` de logica.
