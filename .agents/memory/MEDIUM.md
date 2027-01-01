# Memoria de Medio Prazo (Ciclo, Sprints & Dividas)
<!-- Teto rigoroso: 60 linhas | Poda obrigatoria: mantenha apenas os ultimos 5-8 marcos -->

## 1. Foco do Ciclo Atual
- Implantacao estrutural do Selye Areia (fases 1 e 2 concluidas; fase 3 — Resenha — aguardando turmas ativas).

## 2. Marcos e Sprints Concluidos Recentemente
- [Jan 2027] Refatoracao estrutural Selye Areia: motores puros TDD (`src/core/areia/`), server actions modulares (`areia-plan`, `areia-dupla`, `areia-turma`, `areia-eu`), navegacao 4 abas (`Hoje`, `Plano`, `Turma`, `Eu`), onboarding 4 passos, Mural do CT com reacoes e moderacao, medidor de salto em video (`g·t²/8`) + card Stories e diario de jogo em 20s.
- [Inicial] Implantacao do Antigravity Pro Kit, skills de nicho e Memoria em 3 Camadas.

## 3. Dividas Tecnicas Abertas (Priorizadas)
- Etapa 3: Resenha (chat fechado em tempo real) quando houver turmas ativas no Mural do CT.
- Validacao manual em iPhone e Android reais da precisao do medidor de salto por video em camera lenta.
- Cron de notificacao automatica diaria (`selectDailyAutoNotification`) integrado ao endpoint `/api/notifications/daily-digest` com controle de 1 envio/dia persistido.
- Arquivos legados grandes (`workout.ts`, `planning.ts`, `community.ts`) preservados sem edicao ate validacao do beta.

## 4. Licoes Aprendidas & Bugs Recorrentes Resolvidos
- `agy-audit` e `agy-skeleton` sao funcoes PowerShell; rodar direto no shell enquanto builds/testes rodam via `agy-run`.
- Next.js 16 `cacheComponents: true` exige `export const instant = false;` + `<Suspense>` nas paginas dinamicas.
