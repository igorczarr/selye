# Inteligencia Organica & Critica do Projeto
<!-- Teto rigoroso: 70 linhas | Sem elogios vazios; atualize com sinais reais via handoff ou @project-pulse -->

## 1. Coerencia Produto x Codigo
- Reposicionamento concluido na superficie do produto (4 abas, linguagem da areia, dor privada, campeonato no centro). Codigo legado multimodal permanece no repo escondido por redirects/menu para evitar perda prematura antes do beta.

## 2. Pontos Cegos & Friccoes Silenciosas
- `sendPartnerReaction` e `publishCtMuralPost` gravam notificacoes in-app, mas o disparo automatico push diario 1/dia (`selectDailyAutoNotification`) ainda nao esta conectado a uma coluna de controle `last_auto_push_date` no cron `/api/notifications/daily-digest`.
- A medicao de salto em video (`g·t²/8`) funciona 100% client-side, mas precisa calibracao real contra referencia em iPhone e Android (frame rate de camera lenta).
- Fluxo `getAreiaEuSnapshot` usa a ultima meta ativa para ler `sandSport`; se o usuario nunca salvou meta, assume `beach_volleyball` por padrao.

## 3. Trade-offs & Dissonancias Abertas
- Optou-se por reutilizar as 51 tabelas existentes via metadata JSON tipada em `notes` (zero risco de falha SQL em producao). No pos-beta, se volume de consultas crescer (ex.: analytics de dor ou ranking de arena), extrair colunas/indices dedicados via migracao aditiva.
- Professor do CT comeca somente com publicacao no Mural (sem editar planos individuais), preservando privacidade da dor e simplicidade operacional.

## 4. Alavancas 80/20 (Maior Retorno Agora)
1. Validar manualmente em 10 atletas reais (onboarding -> check-in -> convite dupla -> salto em video).
2. Conectar `selectDailyAutoNotification` ao job diario com persistencia de envio unico/dia.
3. Implementar Resenha (etapa 3) apenas apos haver turmas recorrentes ativas.

## 5. Pulso Atual
- **Coesao/Modularidade:** Novos modulos `areia` coesos e testados; legados grandes intocados.
- **Risco Principal:** Precisao da medicao de salto por video e taxa de ativacao da dupla no beta.
