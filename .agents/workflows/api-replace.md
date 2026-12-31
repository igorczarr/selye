---
description: Audita API externa ou paga pela Politica de Reducao de APIs (Tipos A-E), analisa contrato ou HAR sanitizado e constroi substituto local ou open source.
---
# Workflow /api-replace (Briefing v1.1 -- Independencia de APIs)

Leia sob demanda `~/.gemini/antigravity/skills/intelligence-orchestrator/references/rules/02-api-reduction-policy.md`, `references/domains/api-and-network-analysis.md` e `references/domains/tool-installation-and-evaluation.md`:
1. Separe logica computacional vs dado externo e classifique em Tipo A (logica local), B (fonte publica), C (pagina publica), D (privada/licenciada) ou E (sistema proprio).
2. Se houver `.har` proprio/autorizado, sanitize obrigatoriamente antes com `agy-har <arquivo.har>`.
3. Produza a Matriz de Dependencias completa e, se viavel, construa adaptador substituivel + teste de equivalencia, carga, precisao e TCO antes de desligar a API original.
