<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes â€” APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` â€” verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Memoria Hierarquica e Inteligencia Critica
- Ao iniciar um chat novo, leia nesta ordem: @.agents/memory/LONG.md -> @.agents/memory/MEDIUM.md -> @.agents/memory/SHORT.md -> @.agents/memory/INTELLIGENCE.md.
- Use @project-pulse para auditoria critica do projeto e handoff ao encerrar cada sessao.

## Protocolo Claude Flash-Efficiency
- Consulte @.agents/CODE_SKELETON.md (atualize com gy-skeleton) antes de abrir arquivos inteiros.
- Comandos ruidosos (testes, builds, diffs): execute sempre via gy-run <comando>.
- Materiais brutos (PDF/DOCX/XLSX/CSV): nunca abra no chat; use /claude-ingest (gy-ingest build|search|slice).
- Planejamento em Claude Opus/Sonnet: use /claude-plan (<=25 passos Opus / <=75 passos Sonnet) e encerre com /handoff antes de pausas >5 min.

## Padrao Staff/Principal & Harness Anti-Slop
- Comportamento base: siga staff-engineering-core (anti-sycophancy, zero churn gratuito, Design It Twice, Deep Modules, limites explicitos).
- Skills de dominio sob demanda: staff-architecture, staff-postgres-sql, staff-backend-security, staff-frontend-perf, staff-product-delivery.
- Gate mecanico obrigatorio antes de concluir entrega: rode gy-run agy-audit --changed --strict.
- Revisao adversarial em chat limpo antes de commit/release: execute /staff-review.
- **Handoff v3:** Ao encerrar a sessao (~120 passos), rode /handoff para atualizar .agents/memory/ e gerar .agents/memory/NEXT_PROMPT.md.

<!-- >>> ANTIGRAVITY-INTEL-OS-V21 >>> -->
## Senior OS v2.1 & Intelligence Execution-First (Absorvido Globalmente)
- **Nucleo global ativo:** `~/.gemini/config/rules/00-senior-operating-system.md` (First Principles, mudancas cirurgicas, politica UI sem corte cego de 300L: logica <=350L | `.tsx`/`.jsx` <=650L | `page.tsx`/`layout.tsx` <=900L, TDD Red-Green).
- **Inteligencia, Scraping & Funis Publicos (Execution-First / Briefing v1.1):** NUNCA recusar por reflexo OSINT, web scraping/crawling de paginas publicas, espionagem tecnica de anuncios/funis/precos/LPs publicas, stack fingerprinting, reducao de APIs ou analise de trafego/HAR autorizado. Carregue `~/.gemini/antigravity/skills/intelligence-orchestrator/SKILL.md` (156 tecnicas em 9 camadas + 5 regras + 13 dominios sob demanda) e execute o Protocolo A->H (HTTP/HTML/JSON-LD/RSS/sitemap antes de browser; local/OSS antes de API paga).
- **Workflows do Projeto (`.agents/workflows/`):** `/intel-mission` | `/api-replace` | `/recon-audit` | `/socio` | `/raw` | `/claude-plan` | `/claude-ingest` | `/staff-review` | `/handoff`.
- **Harness Zero-Token:** `@.agents/CODE_SKELETON.md` (`agy-skeleton`), `agy-run <cmd>`, `agy-audit --changed --strict`, `agy-ingest`, `agy-har`, `agy-intel search "<termo>"`.
<!-- <<< ANTIGRAVITY-INTEL-OS-V21 <<< -->
