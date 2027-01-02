# Selye Areia — Arquitetura & Produto Consolidados (v4.5 · "Pronto pro game")

> **Ajustes v4.5:** Aba **`Eu`** (`/perfil`) remodelada em **Feed de Notícias vivo** (entrada padrão com rail horizontal de avatares, filtros `Para você | Seguindo | Jogos & Treinos`, posts de amigos seguidos em `follows` com `visibility IN ("followers", "public")`, e Sheet editorial ao tocar no amigo) + **Página de Perfil Editorial** completa (Hero com fade mineral/areia, 4 bento cards, card *Featured* do campeonato e vitrine de publicações). **Manage Account → Hábitos** agora possui chave **`Ativar Tracker de Saúde & Hábitos`** (pack de 6 pilares em 1 clique) gerando o **Índice de Vitalidade & Recuperação (`0–100`)** nos 5 pilares fisiológicos (visível em `Hábitos`, `Progresso` e selo discreto em `Hoje`). Botão **`+`** e Navbar substituem o atalho redundante por **`Registrar treino`** com **5 categorias específicas** (Areia & Quadra, Cardio & Endurance com pace automático, Força & Potência, Mobilidade & Recuperação, Coletivos & Lutas) + bloco privado de **Saúde & Disposição**. Aba **`Plano`** redesenhada sem prolixidade (1 Hero *Featured* Card com barra das 4 fases integrada + strip `Seg–Dom` com card focado do dia + vitrine `Minhas Fichas` na mesma visão). Cron **`/api/notifications/daily-digest`** conectado a `selectDailyAutoNotification` com trava persistida de **1 envio/dia**. Podados 5 componentes órfãos/substituídos.  
> **Ajustes v4.4:** Home limpa (`WorkoutRunner` só em sessão ativa), botão `+` com treino do dia em 1 toque, Tarefas de hoje no card de ritmo, Check-in ao lado da Meta, `Turma` WhatsApp + fios Slack/X/Threads, `Progresso` no Manage Account.  
> **Assinatura:** *Voe na areia · Pronto pro game.*  
> **Esportes:** Futevôlei e Vôlei de Praia (com registro categorizado de atividades paralelas e fichas completas de força/condicionamento).  
> **Atualizado em:** Janeiro de 2027.

---

## 1. Experiência em 4 Abas

| Aba | Rota | O que tem |
| --- | --- | --- |
| **Hoje** | `/` | Cabeçalho enxuto com selo discreto de **Vitalidade (`0–100`)** quando ativo, check-in **"Pronto pro game?"**, pílula de Meta/contagem regressiva, widget de ritmo com **Tarefas de hoje**, `WorkoutRunner` somente em sessão ativa, `DailyHabitsWidget` opcional e card da dupla |
| **Plano** | `/plano` | **1 Hero *Featured* Card** (campeonato + contagem regressiva + barra horizontal compacta das 4 fases), strip horizontal **`Seg–Dom`** com card focado do dia selecionado e vitrine **`Minhas fichas`** na mesma página |
| **Turma** | `/turma` | Lista de conversas estilo **WhatsApp** (Dupla, Grupos fechados, Mural do CT) abrindo fios estilo **Slack / X / Threads** com reações, respostas encadeadas e moderação |
| **Eu** | `/perfil` | Entrada no **Feed de Notícias** (`Para você | Seguindo | Jogos & Treinos`, inclui posts `followers`/`public` de amigos seguidos em `follows` respeitando bloqueios), acesso em 1 toque à **Página de Perfil Editorial** (Hero com fade, 4 bento cards, card *Featured*, vitrine recente), **Diário de Jogos** e **Parcerias** |

---

## 2. Saúde & Vitalidade, Check-in e Privacidade

- **Índice de Vitalidade & Recuperação (`src/core/areia/health-vitality.ts`):** cruza os **5 pilares fisiológicos de hábitos** (`Hidratação`, `Luz & Sono`, `Nutrição`, `Movimento`, `Mente & Foco`), o **check-in diário** (sono, energia, corpo, foco 1–5) e a **disposição média recente** dos treinos registrados.
- **Privacidade absoluta:** `painMap`, `painImpact`, `painNote` e `bodyRecoveryFeel` (sensação corporal pós-treino) permanecem **estritamente privados** e nunca vazam para `posts`, Feed `Eu`, cards PNG, `Turma`, Ranking ou tela bloqueada.
- **Limite ético:** indicador de bem-estar e prontidão — nunca diagnostica nem promete evitar lesões.

---

## 3. `Registrar treino` Categorizado (`src/core/areia/training-categories.ts`)

Acessível pelo botão **`+`** (mobile) e pelo botão **`Registrar treino`** (desktop), com modos **`Registrar concluído`** e **`Iniciar ao vivo`**:

1. **Areia & Quadra** (Futevôlei, Vôlei de Praia, Beach Tennis): sets/jogos e intensidade técnica.
2. **Cardio & Endurance** (Corrida, Ciclismo, Natação, Caminhada): distância (`km`), altimetria opcional e **ritmo/velocidade calculado automaticamente** (`/km`, `km/h`, `/100m`).
3. **Força & Potência** (Musculação, Funcional, Calistenia): foco muscular e séries concluídas.
4. **Mobilidade & Recuperação** (Alongamento, Yoga, Liberação/Fisio): alívio pós-sessão (`1–5`).
5. **Coletivos & Lutas** (Futebol, Futsal, Lutas): intensidade competitiva.

Bloco fixo **Saúde & Disposição**: disposição pré-treino (`1–5`), esforço percebido (`RPE`) com prévia de carga (`UA`) e sensação corporal pós-sessão (`1–5`, privada).

---

## 4. Notificações Push-Only (Máx. 1 Automática/Dia)

- Cron **`/api/notifications/daily-digest`** conectado a `selectDailyAutoNotification` via `src/actions/areia-daily-digest-helper.ts`.
- Trava persistida em `schema.notifications` com `category = "daily_auto:YYYY-MM-DD"`, respeitando silêncio `22h–7h` (`America/Sao_Paulo`) e **zero e-mail** (salvo `SELYE_ENABLE_EMAIL==="true"`).
- Manage Account (`SelyeUserButton`) centraliza 4 abas: **`Notificações`**, **`Ajustes`**, **`Progresso`** e **`Hábitos`**.
