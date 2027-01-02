# Inteligencia Organica & Critica do Projeto
<!-- Teto rigoroso: 70 linhas | Sem elogios vazios; atualize com sinais reais via handoff ou @project-pulse -->

## 1. Coerencia Produto x Codigo
- Equilibrio recuperado: a simplicidade de 4 abas do Selye Areia agora convive com o motor que o usuario ja valorizava (fichas reais, habitos diarios, streak anual e check-in completo sem rigidez excessiva).

## 2. Pontos Cegos & Friccoes Silenciosas
- Fotos de posts na Turma usam data URL JPEG comprimido (<=360KB) armazenada em `posts.media_urls`. Funciona sem infra extra no beta, mas devera migrar para S3/R2/Vercel Blob assim que grupos crescerem.
- `WorkoutRunner` em **Hoje** compartilha tela com sugestao do plano; validar em mobile pequeno se a hierarquia vertical continua rapida para iniciar treino em <=2 toques.
- `Resenha` nao usa WebSocket/SSE ainda; depende de refresh manual ou acao de envio.

## 3. Trade-offs & Dissonancias Abertas
- Zero DDL destrutivo mantido: `activity_consistency`, `areia_v1` e `group_chat` reaproveitam tabelas existentes (`planning_goals`, `body_metrics`, `posts`, `comments`, `streaks`).
- Dores especificas (11 regioes) permanecem 100% opcionais e privadas mesmo com a expansao social da Turma.

## 4. Alavancas 80/20 (Maior Retorno Agora)
1. Validar o fluxo de compartilhamento externo (`Card PNG` no WhatsApp/Instagram) em dispositivos reais.
2. Conectar push automatico diario 1/dia (`selectDailyAutoNotification`) ao cron.
3. Adicionar upload de midia para Object Storage caso uso de fotos no Feed escale.

## 5. Pulso Atual
- **Coesao/Modularidade:** Novos componentes e actions segmentados dentro dos tetos anti-slop.
- **Risco Principal:** Tamanho de `media_urls` em Postgres se houver grande volume de fotos no Feed.
