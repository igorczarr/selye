# Memoria de Longo Prazo - selye
<!-- Teto rigoroso: 80 linhas | Atualize apenas em mudancas estruturais definitivas -->

## 1. Identidade e Tese do Produto
- **Projeto:** Selye Areia ("Pronto pro game")
- **Tese Central:** O atleta marca o campeonato, executa seus treinos/fichas no Selye, acompanha sua streak anual e evolui com sua dupla e turma.
- **Nicho:** Futevôlei e Vôlei de Praia com suporte completo a fichas de força e hábitos saudáveis.
- **Assinatura:** *Voe na areia · Pronto pro game.*

## 2. Arquitetura Raiz
- **Stack:** Next.js 16.4.5 (App Router, `cacheComponents: true`) | React 19 | TypeScript | Drizzle ORM | Neon PostgreSQL | Clerk | WebAuthn Passkeys | Web Push (VAPID).
- **Navegacao:** 4 abas fixas (`Hoje` `/`, `Plano` `/plano`, `Turma` `/turma`, `Eu` `/perfil`) no dual-shell mobile/desktop.
- **Doc ativa:** `docs/SELYE_AREIA.md` (base historica em `docs/SELYE_COMPLETO.md`).

## 3. Decisoes Arquiteturais Definitivas (ADRs)
- [ADR-01] Modulos coesos: `src/core/areia/`, `src/actions/areia-*.ts`, `src/components/areia/`.
- [ADR-02] Zero DDL destrutivo: tudo mapeado nas 51 tabelas Drizzle existentes (`0000`–`0005`).
- [ADR-03] Professor do CT publica treino/aviso/desafio no Mural sem editar o plano individual dos alunos.
- [ADR-04] Dores especificas (11 regioes) sao opcionais, nao restritivas e estritamente privadas.
- [ADR-05] Execucao nativa de fichas (`WorkoutRunner`), habitos (`DailyHabitsWidget`) e streak anual (`X/365`) preservados no centro de **Hoje**.
- [ADR-06] Conta & Notificacoes: `Ajustes`, `Habitos` e `Notificacoes` (push-only, sem e-mail) vivem em abas dedicadas do Manage Account (`SelyeUserButton` / `UserButton.UserProfilePage`), com pontinho de nao lidas no avatar e apenas o numero de dias ativos no topo.
- [ADR-07] Alinhamento Plano <-> Fichas: fonte unica bidirecional entre `dayRoutineMap` e `workout_templates.dayOfWeek`; o checklist de **Hoje** reflete exatamente os exercicios da ficha vinculada ao dia.

## 4. Invariantes Inegociaveis
- **Dor privada:** `painMap`, `painImpact` e `painNote` nunca vazam para dupla, Feed, Resenha, Ranking ou cards compartilhados.
- **Notificacoes:** push-only (zero envio por e-mail salvo `SELYE_ENABLE_EMAIL==="true"`), max. 1 automatica/dia, silencio 22h–7h, zero mencao a dor na tela bloqueada.
- **Limite etico:** nunca prometer evitar lesao ou diagnosticar; prazos sao ponto de partida para revisao profissional.
