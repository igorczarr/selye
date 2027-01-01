# Memoria de Curto Prazo (Fluxo Imediato)
<!-- Teto rigoroso: 40 linhas | Sobrescreva a cada handoff -->

## Foco Atual
- Concluir validacao visual manual em localhost das 4 abas do Selye Areia e preparar o beta com atletas de areia.

## Concluido na Ultima Sessao
- Dominio puro `src/core/areia/` com TDD (20 novos testes).
- Server actions `areia-types`, `areia-plan`, `areia-dupla`, `areia-turma`, `areia-eu`.
- Shell de 4 abas (`Hoje`, `Plano`, `Turma`, `Eu`), onboarding 4 passos, redirects legados (`/calendario`, `/equipes`, `/comunidade`).
- Consolidacao documental em `docs/SELYE_AREIA.md` + link no `docs/SELYE_COMPLETO.md`.

## Arquivos em Jogo
- `src/core/areia/*`, `src/actions/areia-*.ts`, `src/components/areia/*`, `src/app/{page,plano,turma,perfil,onboarding}/page.tsx`, `src/components/navigation/{mobile-top-bar,bottom-pill,navbar}.tsx`, `docs/SELYE_AREIA.md`.

## Status de Verificacao
- Rodando suite completa de testes, `tsc --noEmit`, `npm run build` e `agy-audit --changed --strict`.

## Proximo Passo Atomico
- Testar o fluxo completo em localhost (onboarding -> Hoje -> check-in com dor -> Plano -> Turma -> Salto/Jogo) e integrar cron de `selectDailyAutoNotification` em `/api/notifications/daily-digest`.
