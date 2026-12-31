# Memoria de Longo Prazo - selye
<!-- Teto rigoroso: 80 linhas | Atualize apenas em mudancas estruturais definitivas -->

## 1. Identidade e Tese do Produto
- **Projeto:** selye
- **Nicho / Vertical:** Saude, Bem-Estar, Alostase & Fitness
- **Proposta de Valor Central:** Aplicacao de gestao de energia, estresse e bem-estar (Bateria do Corpo) com modelagem fisiologica individualizada e experiencia calma.

## 2. Arquitetura Raiz
- **Stack:** Frontend React/TypeScript | Backend dedicado
- **Higiene de Repo:** codigo separado de dados/caches/builds (ver .antigravityignore).

## 3. Decisoes Arquiteturais Definitivas (ADRs)
- [ADR-01] Modulos e componentes coesos (<300 linhas), contratos tipados na fronteira.
- [ADR-02] Validacao via erify-fast; conferencias visuais feitas manualmente em localhost.
- [ADR-03] Chats descartaveis (~100-150 passos) ancorados em .agents/memory/.

## 4. Invariantes Inegociaveis
- UX calma, nao-ansiogena e check-ins de baixissima friccao.
- Privacidade rigorosa LGPD para dados sensiveis de saude.
- Limite etico claro (apoio a habitos/autoconhecimento, nunca diagnostico medico).
- Nunca expor segredos/chaves de API no codigo, prompts ou logs.
