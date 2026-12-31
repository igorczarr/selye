---
description: "Handoff v3: atualiza e poda .agents/memory/ (LONG, MEDIUM, SHORT, INTELLIGENCE), grava .agents/memory/NEXT_PROMPT.md e devolve o prompt denso iniciado com /plan /grill-me pronto para o proximo chat limpo."
---
# Workflow /handoff (v3 - Autocontido)

Execute SEM alterar codigo de producao:

1. **Atualize e pode `.agents/memory/`:**
   - `SHORT.md` (<=40 linhas, sobrescrever), `MEDIUM.md` (<=60 linhas se fechou marco/divida), `LONG.md` (<=80 linhas apenas em ADR permanente), `INTELLIGENCE.md` (<=70 linhas, leitura critica real).
2. **Grave `.agents/memory/NEXT_PROMPT.md`** usando EXATAMENTE o formato denso abaixo (substituindo todos os colchetes por caminhos, comandos, scripts e fatos reais do repositorio; zero placeholders, zero segredos reais):
   - Linha 1: `/plan /grill-me`
   - Abertura: confirmacao de `.agents/memory/` atualizada + instrucao de leitura na ordem `LONG -> MEDIUM -> SHORT -> INTELLIGENCE`.
   - Bullets obrigatorios: **Estado atual & verificacao**, **Pendencias de ambiente, dados & release**, **Mapa cirurgico (reuso obrigatorio, zero varredura)**, **Objetivo desta sessao + DoD**, **Invariantes inegociaveis**, **Decisoes travadas & caminhos descartados**, **Alavanca 80/20 imediata**, **Ponto cego critico para o `/grill-me` atacar primeiro** e **Disciplina de sessao**.
3. **Responda no chat apenas com:**
   - Confirmacao em 1 linha dos arquivos atualizados + `NEXT_PROMPT.md` salvo;
   - O bloco `markdown` copiavel identico ao `NEXT_PROMPT.md` (PROIBIDO retornar lista antiga de 6 bullets soltos);
   - 1 Provocacao Critica (max 2 linhas).
