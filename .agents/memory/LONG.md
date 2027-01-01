# Memoria de Longo Prazo - selye
<!-- Teto rigoroso: 80 linhas | Atualize apenas em mudancas estruturais definitivas -->

## 1. Identidade e Tese do Produto
- **Projeto:** Selye Areia
- **Tese Central:** O atleta marca o campeonato, e o app e a dupla o levam até lá.
- **Nicho:** Futevôlei e Vôlei de Praia (amadores competitivos e alunos de CT/arena).
- **Assinatura:** *Voe na areia.* | Palavras da casa: dupla, CT, campeonato, afinar, voar.

## 2. Arquitetura Raiz
- **Stack:** Next.js 16.4.5 (App Router, `cacheComponents: true`) | React 19 | TypeScript | Drizzle ORM | Neon PostgreSQL | Clerk | WebAuthn Passkeys | Web Push (VAPID).
- **Navegacao:** 4 abas fixas (`Hoje` `/`, `Plano` `/plano`, `Turma` `/turma`, `Eu` `/perfil`) no dual-shell mobile/desktop.
- **Doc ativa:** `docs/SELYE_AREIA.md` (base historica em `docs/SELYE_COMPLETO.md`).

## 3. Decisoes Arquiteturais Definitivas (ADRs)
- [ADR-01] Modulos e componentes coesos (`src/core/areia/`, `src/actions/areia-*.ts`, `src/components/areia/`).
- [ADR-02] Zero DDL destrutivo: Selye Areia mapeado sobre as 51 tabelas existentes (`0000`–`0005`); rotas legadas escondidas/redirecionadas sem apagar codigo.
- [ADR-03] Professor do CT publica treino/aviso/desafio no Mural na v1 — SEM editar o plano individual dos alunos (privacidade da dor + escala).
- [ADR-04] Ordem de construcao: (1) Calendario, plano e dupla -> (2) Mural do CT com reacoes/moderacao -> (3) Resenha (chat em tempo real).

## 4. Invariantes Inegociaveis
- **Dor privada:** `painMap` e `painImpact` nunca vazam para dupla, Mural do CT, card do salto ou tela bloqueada.
- **Tom de voz:** sem jargao (ACWR, `%` de prontidao, culpa de streak). Notificacoes: max. 1 automatica/dia, silencio 22h–7h.
- **Limite etico:** nunca prometer evitar lesao ou diagnosticar; prazos sao ponto de partida para o preparador fisico revisar.
