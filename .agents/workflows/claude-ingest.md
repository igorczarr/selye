---
description: "Protocolo zero-bloat de ingestao de PDFs, DOCX, XLSX, CSV e docs: indexa localmente em SQLite FTS5 via agy-ingest e consulta apenas trechos cirurgicos (BM25 + slice) sem poluir a janela de contexto."
---
# Workflow /claude-ingest (Zero-Bloat Ingestion)

Aplique a skill `claude-flash-protocol` para ingerir ou consultar materiais pesados sem gastar contexto:

1. **Proibido ler arquivo bruto no chat:** Nunca abra diretamente `.pdf`, `.docx`, `.xlsx`, `.csv` ou dumps longos.
2. **Indexar localmente (0 tokens):** Se a pasta/arquivo ainda nao foi indexada ou mudou, execute no terminal:
   `agy-ingest build <pasta_ou_arquivo>`
3. **Auditar indice:** Leia `@.agents/ingest/MANIFEST.md` (ou rode `agy-ingest stats`).
4. **Consultar cirurgicamente:** Use `agy-ingest search "<termos>" -k 6` para localizar `doc_id` e linhas, e `agy-ingest slice <doc_id> <ini> <fim>` para ler apenas os trechos exatos necessarios.
5. **Saida em disco:** Se o objetivo for estruturar dados (ex.: questoes, tabelas, regras), escreva um script Python deterministico local para processar o banco `.agents/ingest/knowledge.db` em lote e valide com `agy-run`.
