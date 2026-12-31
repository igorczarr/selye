---
description: "Planejamento cirurgico em modo Claude Flash-Efficiency (<=20 passos): le memoria + CODE_SKELETON, gera contrato executavel em .agents/PLAN_CONTRACT.md e prepara /handoff para execucao barata."
---
# Workflow /claude-plan (Opus/Sonnet Bisturi)

Aplique a skill `claude-flash-protocol` em modo de maxima economia:

1. **Boot Unico e Estavel:** Leia apenas `@.agents/memory/LONG.md`, `MEDIUM.md`, `SHORT.md`, `INTELLIGENCE.md` e `@.agents/CODE_SKELETON.md` (se existir). Se o projeto tiver materiais ingeridos, leia `@.agents/ingest/MANIFEST.md`. Nao varra o repositorio.
2. **Critica Rapida (Pre-Check):** Se houver contradicao com `LONG.md`, risco silencioso ou escopo inflado, aponte em ate 4 linhas objetivas antes de planejar.
3. **Contrato em Disco (`.agents/PLAN_CONTRACT.md`):** Grave um plano enxuto e executavel por qualquer modelo (Sonnet Low ou Gemini Flash/Orchestrator) contendo:
   - Objetivo + Criterio de Pronto (DoD) mensuravel;
   - Arquivos exatos a criar/editar (com faixas de linhas de `CODE_SKELETON.md`);
   - Contratos de dados/API/tipos e invariantes criticas;
   - Sequencia atomica de implementacao + testes obrigatorios (`agy-run ...`).
4. **Entrega Curta:** Responda no chat em no maximo 8 linhas confirmando `.agents/PLAN_CONTRACT.md` e instruindo o proximo passo (executar aqui se pequeno, ou rodar `/handoff` para executar no modelo mais leve).
