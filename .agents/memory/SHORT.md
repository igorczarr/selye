# Memoria de Curto Prazo (Fluxo Imediato)
<!-- Teto rigoroso: 40 linhas | Sobrescreva a cada handoff -->

## Foco Atual
- Validar em localhost os ajustes v4.3 (alinhamento Plano ↔ Fichas, notificações no avatar, botão `+` com Treino e fichas, widget de ritmo colapsável).

## Concluido na Ultima Sessao
- **Plano ↔ Fichas (sincronização bidirecional):** `loadRoutineQuickOptions` carrega exercícios reais ordenados; `syncRoutineTemplateDayOfWeek` mantém `workout_templates.dayOfWeek` e `dayRoutineMap` em sincronia; checklist de **Hoje** usa exatamente os exercícios da ficha vinculada (TDD 161/161).
- **Notificações no avatar:** aba `Notificações` dedicada em `SelyeUserButton` (`UserButton.UserProfilePage`) com pontinho de não lidas; `AccountNotificationsPanel` dispara evento `selye:notifications-updated`.
- **Top bar & botão `+`:** antigo espaço do sino exibe apenas o contador limpo de dias ativos (`activeDaysInYear`); `0d · 0/365` removido do header de Hoje; botão `+` abre **Treino e fichas** no topo com início em 1 toque.
- **Hoje & Plano:** card de ritmo ganhou **Reduzir / Expandir**, botão **`Fechar treino`** e atalho **`Abrir ficha`**; header de Plano simplificado para **`Seu plano`** + **`para {meta}`**; aba Minhas fichas mostra os dias vinculados e inicia treino direto.

## Arquivos em Jogo
- `src/actions/{areia-types,areia-routines-helper,areia-plan}.ts`
- `src/core/areia/{daily-prescription,championship-planner.test}.ts`
- `src/components/areia/{account-notifications-panel,areia-hoje-view,areia-plano-view}.tsx`
- `src/components/navigation/{selye-user-button,mobile-top-bar,navbar}.tsx`

## Status de Verificacao
- Executando `npm test`, `npx tsc --noEmit`, `agy-audit --changed --strict`, `npm run build` e `agy-skeleton`.

## Proximo Passo Atomico
- Testar manualmente em localhost o botão `+`, o pontinho/aba `Notificações` na conta, o toggle Reduzir/Expandir e o vínculo Plano ↔ Fichas.
