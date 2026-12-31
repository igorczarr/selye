---
trigger: glob
globs: "**/*.tsx, **/*.jsx, **/*.css, **/*.scss"
description: "Diretrizes de arquitetura frontend, design autoral, modularidade e validacao enxuta."
---
# Regras de Frontend e UI

1. **Design Autoral (Zero Estetica Generica de IA):** Evite icones cliches (ex.: `Sparkles`), excesso de cards/caixas aninhadas e zonas mortas assimetricas. Priorize hierarquia tipografica clara, margens laterais consistentes e densidade informacional limpa.
Limites de tamanho por camada: siga a secao 'Politica de Tamanho de Arquivos em Front-end' abaixo (logica <=350L, UI <=650L, paginas <=900L).
3. **Contratos Tipados:** Use TypeScript estrito; proibido `any` ou `@ts-ignore` para mascarar incompatibilidade com o backend.
4. **Validacao Economica:** Apos alterar UI, rode apenas `verify-fast` (ou `tsc --noEmit && npm run build`). Nunca abra o navegador automaticamente.

<!-- >>> UI-LINE-POLICY-V2 >>> -->
## Politica de Tamanho de Arquivos em Front-end (Sem Fragmentacao Artificial)
- **Tetos reais por camada:** logica pura e hooks (`use*.ts`, helpers) <= 350 linhas | componentes UI (`.tsx`/`.jsx`) <= 650 linhas | paginas e layouts (`page.tsx`, `layout.tsx`, landing pages) <= 900 linhas.
- **NUNCA fatie markup coeso por contagem cega de linhas** (evite subcomponentes rasos de uso unico como `HeroLeft.tsx` ou `CardHeader.tsx` que geram *prop drilling* e destroem a coesao visual).
- **Extraia apenas por gatilho estrutural real:** (1) logica/estado pesado -> custom hook (`use*.ts`) ou helper puro; (2) bloco reutilizado em >= 2 telas -> componente compartilhado; (3) arrays longos de copy/FAQ/planos -> `*.data.ts`; (4) isolamento real de performance/re-render.
<!-- <<< UI-LINE-POLICY-V2 <<< -->
