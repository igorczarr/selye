# Memoria de Medio Prazo (Ciclo, Sprints & Dividas)
<!-- Teto rigoroso: 60 linhas | Poda obrigatoria: mantenha apenas os ultimos 5-8 marcos -->

## 1. Foco do Ciclo Atual
- Polimento e validacao em producao da camada v4.1 ("Pronto pro game") com atletas reais.

## 2. Marcos e Sprints Concluidos Recentemente
- [Jan 2027 - v4.1] Retorno do check-in diario completo ("Pronto pro game?", 4 dimensoes 1-5 + 11 regioes de dor opcionais/privadas), `WorkoutRunner` + `DailyHabitsWidget` em Hoje, `AnnualStreakCard` (dias ativos no ano + heatmap 84d + `syncUserStreakFromActivity`), plano customizavel por atleta (nivel, foco, duracao, meta de salto, edicao dia a dia com vinculo a fichas reais) e Turma como rede social (Feed com foto/comentarios/compartilhar fora, Resenha, Ranking semanal GymRats e Grupos de amigos).
- [Jan 2027 - v4.0] Reposicionamento Selye Areia em 4 abas, calendario de campeonato, dupla fechada, Mural do CT e salto em video (`g·t²/8`).

## 3. Dividas Tecnicas Abertas (Priorizadas)
- Conectar `selectDailyAutoNotification` ao cron `/api/notifications/daily-digest` com controle de 1 envio diario persistido.
- Real-time via SSE/polling leve opcional na aba **Resenha** (hoje com botao de atualizar).
- Validacao manual em iPhone e Android da precisao do salto por video e do compartilhamento nativo de card PNG.
- Migrar midias de posts (hoje JPEG comprimido data URL <=360KB) para Object Storage se volume crescer no beta.

## 4. Licoes Aprendidas & Bugs Recorrentes Resolvidos
- `getDayOfYear(date)` em `src/core/editorial/daily-quotes.ts` retorna objeto `{ dayOfYear, totalDaysInYear, year }`, nao numero primitivo.
- `agy-audit` exige zero `catch` vazio e teto de 350L para `.ts` de logica.
