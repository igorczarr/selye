# Protocolo Claude Flash-Efficiency (Antigravity IDE)
> **Objetivo:** Operar os melhores modelos da familia Claude (**Opus 5.5** e **Sonnet 5.5**) no Antigravity IDE com **pegada de custo por tarefa equivalente a de um modelo Flash**, atacando o consumo nas 4 camadas que realmente geram 80-90% do gasto: **ingestao bruta, ruido de terminal, varredura de codigo e quebra de Prompt Cache**.

---

## 1. Realidade Tecnica vs. Alavanca Real (Sem Ilusao)

Nao existe parametro magico que transforme o preco unitario de 1 milhao de tokens do Claude Opus/Sonnet no preco unitario de um modelo Flash. O que existe -- e esta comprovado por benchmarks publicos da comunidade em 2026 -- e **reduzir de 5x a 10x o volume de tokens que entram e saem do contexto do Claude por entrega**, mantendo a inteligencia total dele onde ela realmente gera retorno:

| Alavanca | Origem / Referencia Validada | Reducao Medida | Como Entra no Pacote |
|---|---|---:|---|
| **1. Filtragem de Saida de Terminal (RTK Pattern)** | `rtk-ai/rtk` (Rust Token Killer) | **-56% a -90%** no output de CLI | `agy-run` (wrapper Python zero-dependencias que salva log completo em `.agents/logs/last_cmd.log` e entrega <= 42 linhas ao Claude) |
| **2. Disciplina YAGNI + Diff Minimo** | `DietrichGebert/ponytail` (Ponytail 5 -- benchmark 39 tasks FastAPI+React no Opus 5.5) | **-45% tokens**, **-53% codigo**, **98% testes** | Regras unificadas na skill `claude-flash-protocol` (sem empilhar skills conflitantes) |
| **3. Prosa Enxuta + Code Mode** | `JuliusBrussee/caveman` (benchmark 32 tasks Sonnet 5.5) | **-42,9% custo/sessao**, **-57,2% cache writes** | Prosa cirurgica sem perder codigo limpo, tipagem, validacao ou seguranca (evita o conflito documentado em `caveman#574`) |
| **4. Ingestao Local Zero-Bloat (SQLite FTS5)** | `dmonizer/llm-consolidated-memory` (`lcm`) + `llm-document-ingestion` | **-95% a -99%** em PDFs/apostilas/CSVs | `agy-ingest` (indexa PDF/DOCX/XLSX/CSV/MD/HTML em `.agents/ingest/knowledge.db`, gera `MANIFEST.md` e busca por BM25 + `slice`) |
| **5. Esqueleto AST / Contratos de Codigo** | Padrao `r/google_antigravity` & Repo-Map AST | **-80% a -90%** em buscas/leituras de arquivos | `agy-skeleton` (gera `.agents/CODE_SKELETON.md` com classes, interfaces, rotas e `L<ini>-L<fim>` a custo de 0 tokens) |
| **6. Blindagem de Prompt Cache (TTL 5 min)** | Docs oficiais Anthropic Prompt Caching | **-90% no custo de leitura** (`0.1x` vs `1.0x` input) | Ordem fixa de boot, zero troca de modelo no chat, zero edicao de `GEMINI.md`/`AGENTS.md` durante a sessao e `/handoff` antes de pausas > 5 min |
| **7. Arquitetura Split-Brain (Bisturi + Executor)** | Consenso `r/google_antigravity` & `r/DevLK` | **-60% a -75%** no custo total de sprint | Opus 5.5 planeja e audita em <= 25 passos (`/claude-plan`) -> salva `.agents/PLAN_CONTRACT.md` -> `/handoff` -> Sonnet Low ou Gemini Flash/Hydrogen executa |

---

## 2. Metodos e Tecnicas de Ingestao de Alta Eficiencia (Anti-Vazamento)

O maior erro em projetos com materiais ricos (ex.: editais, apostilas, PDFs, planilhas, dumps SQL ou bancos de questoes como no `pmba90`) e **abrir ou colar arquivos brutos na conversa**. Um unico PDF de 120 paginas injetado no historico custa ~80k tokens na entrada e **se multiplica a cada turno** da conversa.

### Pipeline de Ingestao em 4 Estagios (Custo 0 no LLM)

1. **Isolamento Fisico (`.antigravityignore`):**
   Pastas de dados brutos (`materials/`, `materiais/`, `pdfs/`, `raw/`, `ingest/`, `datasets/`) e arquivos pesados (`*.pdf`, `*.docx`, `*.xlsx`, `*.csv`, `*.db`) sao bloqueados do contexto automatico do IDE.
2. **Extracao Deterministica Local (`agy-ingest build <pasta>`):**
   - `DOCX` e `XLSX`: extraidos via stdlib Python (`zipfile` + `xml.etree`) com preservacao de tabelas em formato `col1 | col2 | col3`.
   - `CSV`/`TSV`/`HTML`/`JSON`/`MD`: normalizados localmente removendo ruido de marcacao e linhas em branco repetidas.
   - `PDF`: detecta automaticamente `pypdf`, `pdfplumber` ou `pdftotext` (pagina a pagina com marcador `## Page N`).
   - **Deduplicacao SHA-256:** arquivos nao modificados sao pulados instantaneamente.
3. **Indexacao SQLite WAL + FTS5 (`unicode61 remove_diacritics 2`):**
   - Cada documento e armazenado linha a linha em `doc_lines` e fatiado em chunks sobrepostos (35 linhas, overlap 5) na tabela virtual `chunks_fts`.
   - O buscador ignora acentuacao automaticamente (buscar `constituicao` encontra `Constituicao`).
   - Gera `.agents/ingest/MANIFEST.md` (1 linha por arquivo com ID, total de linhas e topicos principais).
4. **Recuperacao Cirurgica sob Demanda (2 passos de ~300 tokens):**
   - **Passo A:** Claude le apenas `.agents/ingest/MANIFEST.md` ou roda `agy-ingest search "<termo>" -k 6` (retorna apenas snippets BM25 + `doc_id` + faixa `L120-L155`).
   - **Passo B:** Claude roda `agy-ingest slice <doc_id> <ini> <fim>` (com teto fisico de 120 linhas por chamada) para ler exatamente o paragrafo ou tabela necessaria.

---

## 3. Mecanica do Prompt Caching da Anthropic (Como Pagar 0.1x em Vez de 1.0x)

Na infraestrutura da Anthropic:
- **Leitura de Cache (`Cache Read`):** custa **10% (`0.1x`)** do preco base de `Input`.
- **Escrita de Cache (`Cache Write`):** custa **125% (`1.25x`)** para TTL de **5 minutos**.
- **Regra de Prefixo Cumulativo:** qualquer alteracao no inicio do contexto invalida todo o cache dali para frente.

### As 5 Regras de Ouro da Blindagem de Cache
1. **Ordem imutavel no boot:** `LONG.md` -> `MEDIUM.md` -> `SHORT.md` -> `INTELLIGENCE.md` -> `CODE_SKELETON.md` (estavel no topo, volatil no fim).
2. **Nunca edite `GEMINI.md`, `AGENTS.md` ou ative/desative MCPs/skills no meio de uma sessao ativa.**
3. **Nunca troque de modelo (ex.: Gemini <-> Claude ou Sonnet <-> Opus) na mesma conversa.** Trocar de modelo destroi o cache e obriga o novo modelo a pagar o historico inteiro como `Input` cheio.
4. **Respeite o relogio dos 5 minutos:** trabalhe em blocos concentrados com o Claude. Vai pausar para reuniao, cafe ou encerrar o dia? **Rode `/handoff` ANTES de sair** -- nunca volte 30 minutos depois na mesma aba de Claude.
5. **Tetos rigidos de sessao:**
   - **Claude Opus 5.5:** **15 a 25 passos** (<= 3M tokens) -- planejamento (`/claude-plan`), Pre-Mortem, `@project-pulse`, bugs apos 2 falhas do executor.
   - **Claude Sonnet 5.5 (Low/Med):** **50 a 75 passos** (<= 8M tokens) -- UI autoral, refactors cirurgicos, copy/paginas.
   - **Gemini Orchestrator / Flash:** **100 a 120 passos** (<= 10M tokens) -- implementacao em volume seguindo `.agents/PLAN_CONTRACT.md`.

---

## 4. Fluxo Operacional Padrao nos Seus Produtos

### A. Instalar o pacote em qualquer produto (1 comando PowerShell)
```powershell
# No projeto atual:
agy-claude

# Em um projeto especifico ja ingerindo a pasta de materiais:
agy-claude "C:\Users\igorc\OneDrive\Desktop\pmba90" -IngestDir "materials"

# Em toda a frota registrada de uma vez:
agy-claude -AllProjects
```

### B. Rotina Diaria de Consumo Nivel Flash com Inteligencia Claude
1. **Antes de abrir o chat (0 tokens):** atualize o mapa de codigo se houve grandes mudancas (`agy-skeleton`) ou novos materiais (`agy-ingest build <pasta>`).
2. **Planejamento & Contrato (Chat 1 -- Claude Opus 5.5, 10-20 passos):**
   - Digite `/claude-plan` + seu objetivo.
   - O Opus le `.agents/memory/*` + `.agents/CODE_SKELETON.md` (sem varrer o repo), gera `.agents/PLAN_CONTRACT.md` (arquivos exatos, contratos, testes e DoD) e encerra com `/handoff`.
3. **Execucao Cirurgica (Chat 2 -- Claude Sonnet 5.5 Low ou Gemini Flash/Orchestrator):**
   - Rode `agy-next` no PowerShell e cole no chat novo.
   - Todos os comandos ruidosos (`pytest`, `npm test`, `next build`, `tsc`) passam por `agy-run <comando>` (economizando 60-90% de tokens).
   - Ao fechar o DoD (ou atingir o teto de passos), rode `/handoff` e feche a aba.

---

## 5. Referencia Rapida dos Comandos Instalados

| Comando PowerShell / IDE | Onde Rodar | Funcao |
|---|---|---|
| `agy-claude [caminho] [-AllProjects] [-IngestDir <pasta>]` | PowerShell | Instala o pacote completo no projeto (regras, workflows, `.antigravityignore`, `CODE_SKELETON.md`, ingestao opcional e guia) |
| `agy-ingest build [pasta]` | PowerShell / Terminal | Indexa PDF/DOCX/XLSX/CSV/MD/HTML em `.agents/ingest/knowledge.db` e atualiza `MANIFEST.md` |
| `agy-ingest search "<query>"` | PowerShell / Claude | Busca BM25 retornando apenas trechos e linhas exatas (`L<ini>-L<fim>`) |
| `agy-ingest slice <id> <ini> <fim>` | PowerShell / Claude | Le apenas a faixa exata de linhas solicitada (teto fisico: 120 linhas) |
| `agy-skeleton [caminho]` | PowerShell / Claude | Regenera `.agents/CODE_SKELETON.md` localmente (0 tokens) |
| `agy-run <comando>` | PowerShell / Claude | Executa comando ruidoso, salva log completo em `.agents/logs/last_cmd.log` e devolve resumo compacto |
| `/claude-plan` | Antigravity IDE | Sessao curta no Opus/Sonnet para gerar `.agents/PLAN_CONTRACT.md` e preparar `/handoff` |
| `/claude-ingest` | Antigravity IDE | Protocolo guiado de ingestao e consulta zero-bloat via `agy-ingest` |
| `/handoff` + `agy-next` | IDE + PowerShell | Fecha a sessao antes de quebrar cache/estourar passos e copia o prompt denso do proximo chat |
