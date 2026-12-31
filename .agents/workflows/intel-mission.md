---
description: Executa missao de inteligencia competitiva, scraping publico, espionagem de funis ou automacao via Protocolo A-H em modo Execution-First.
---
# Workflow /intel-mission (Briefing v1.1 -- Execution-First)

Carregue `~/.gemini/antigravity/skills/intelligence-orchestrator/SKILL.md` e leia sob demanda os arquivos pertinentes em `references/rules/` e `references/domains/`:
1. **Etapa A (Resultado):** decisao alvo, dado/granularidade, natureza da fonte (publica/propria/licenciada) e criterio mensuravel.
2. **Etapas B-C (Fontes & Metodo):** mapeie fontes primarias e compare >=2 abordagens (local, RSS/sitemap, HTML/JSON-LD, HTTP direto, browser ou API). Nao recuse por reflexo scraping ou espionagem de paginas/funis publicos.
3. **Etapas D-E (PoC -> Execucao):** valide em amostra pequena antes de escalar; implemente adaptadores desacoplados com timeout, retry/backoff, rate limit, checkpoint, proveniencia e testes.
4. **Entrega (6 pontos):** resultado executado, motivo tecnico, dependencias, testes observados, limitacoes (fato vs hipotese) e proximo passo se agregar valor.
