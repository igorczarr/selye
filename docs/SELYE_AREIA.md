# Selye Areia — Arquitetura & Produto Consolidados (v4.4 · "Pronto pro game")

> **Ajustes v4.4:** **Home (`Hoje`) limpa** (`Treino e fichas` oculto; `WorkoutRunner` só aparece se houver treino em andamento); botão **`+`** mostra **apenas o treino do dia** para iniciar em 1 toque; widget de ritmo exibe **Tarefas de hoje** (não a ficha inteira); **Check-in intuitivo** ao lado do botão de **Meta**; **Lista de hábitos opcional** configurável em **Manage Account → Hábitos**; **Progresso** movido para **Manage Account → Progresso**; aba **`Eu`** refeita estilo **perfil do Facebook** (capa, avatar, parcerias, publicações e jogos compartilháveis); aba **`Turma`** estilo **WhatsApp** na lista de conversas + **Slack / X / Threads** ao abrir cada fio com respostas encadeadas.  
> **Ajustes v4.3:** **Treino e fichas** dentro do botão **`+`** (início rápido das fichas reais ou treino livre); **Notificações** movidas para o avatar da conta (pontinho de não lidas + aba `Notificações` na dock do Manage Account); topo limpo exibindo apenas o número de **dias ativos**; card de ritmo em **Hoje** com botão **Reduzir / Expandir** e ação **"Fechar treino"**; cabeçalho de **Plano** simplificado para **"Seu plano"** + *"para {meta}"*; sincronização bidirecional **Plano ↔ Fichas** (`dayRoutineMap` ↔ `workout_templates.dayOfWeek`, checklist de Hoje populado pelos exercícios reais da ficha vinculada).  
> **Ajustes v4.2:** Checklist progressivo com barra de progresso em **Hoje** (sem atividades genéricas e sem ícone de estrela); **Sino refeito** (push-only, sem e-mail, leitura persistida de verdade e toques divertidos recíprocos entre parceiros); **Diário de jogos** com seleção de parceiro e adversários pela rede de amigos + modo **Baba / Rachão** (estilo GymRats); **Ajustes** movido para o **Manage Account** (`/ajustes` e `UserButton.UserProfilePage`); esportes (um, outro ou ambos) selecionados internamente; **Histórico físico** no lugar de "histórico privado de dor".  
> **Assinatura:** *Voe na areia · Pronto pro game.*  
> **Esportes:** Futevôlei e Vôlei de Praia (com execução completa de fichas de força/condicionamento no Selye).  
> **Atualizado em:** Janeiro de 2027.

---

## 1. Experiência em 4 Abas

| Aba | Rota | O que tem |
| --- | --- | --- |
| **Hoje** | `/` | Pílula de streak & dias ativos no ano (`Xd · Y/365`), check-in **"Pronto pro game?"** (4 dimensões 1–5 + dores opcionais e privadas em 11 regiões), sugestão da fase do campeonato, **`WorkoutRunner` completo** (execução real de fichas com séries/peso/reps/cronômetro), **`DailyHabitsWidget`** (hábitos saudáveis diários) e card da dupla |
| **Plano** | `/plano` | Contagem regressiva, personalização por atleta (nível, foco, duração, meta de salto, notas), semana editável dia a dia com vínculo às **fichas reais do Selye** e sub-aba **`Minhas fichas`** |
| **Turma** | `/turma` | Rede social atlética fechada com 4 sub-abas: **`Feed`** (estilo X + GymRats com foto, atividade, reações, comentários e compartilhamento externo), **`Resenha`** (chat estilo WhatsApp/Telegram com aviso fixado), **`Ranking`** (placar semanal estilo GymRats) e **`Grupos`** (Dupla, Grupo de Amigos, Mural do CT e moderação) |
| **Eu** | `/perfil` | **`Progresso`** (card de **Dias Ativos no Ano `X/365`** + heatmap 84 dias + medidor de salto `g·t²/8` + card Stories), **`Jogos`** (diário em 20s + card compartilhável) e **`Ajustes`** (esporte, `HealthyHabitsManager`, Face ID, avisos da dupla 22h–7h, histórico privado de dor, exportação LGPD) |

---

## 2. Check-in Diário "Pronto pro game?" (Flexível e Privado)

- **4 dimensões rápidas (1–5):** Sono, Energia, Corpo e Foco.
- **Mapa de dor opcional (recolhido por padrão):** 11 regiões específicas agrupadas em **Superiores** (`Ombro`, `Cotovelo / Punho`, `Pescoço / Trapézio`), **Tronco** (`Lombar`, `Core / Abdômen`) e **Inferiores** (`Quadril / Adutor`, `Posterior de coxa`, `Anterior de coxa`, `Joelho`, `Panturrilha`, `Tornozelo / Pé`) + nota privada opcional.
- **Não restritivo:** o Selye sugere adaptações opcionais conforme a região, mas preserva a autonomia do atleta para seguir sua ficha. Dor que trava o treino exibe aviso ético para avaliação profissional.
- **Privacidade absoluta:** `painMap`, `painImpact` e `painNote` ficam restritos a `body_metrics` (`visibility = "private"`) e nunca aparecem na dupla, Feed, Resenha, Ranking ou cards compartilhados.

---

## 3. Consistência Anual, Fichas & Hábitos

- **Execução nativa:** `WorkoutRunner` e `/treinos` continuam completos no Selye. Toda sessão concluída, treino rápido ou jogo em 20s atualiza a tabela `streaks` via `syncUserStreakFromActivity`.
- **Dias ativos no ano:** `AnnualStreakCard` mostra `X/365` dias ativos, streak diária, recorde diário, streak semanal e mapa de calor das últimas 12 semanas (84 dias).
- **Hábitos saudáveis:** `DailyHabitsWidget` em **Hoje** e `HealthyHabitsManager` em **Eu → Ajustes (`#habitos`)**.

---

## 4. Plano Customizável por Atleta

Em `/plano`, o atleta pode ajustar:
- **Esporte**, **Campeonato**, **Data**, **Prioridade** (`principal` ou `preparatorio`).
- **Nível** (`iniciante`, `intermediario`, `avancado`, `competitivo`).
- **Foco** (`equilibrado`, `salto_explosao`, `forca_prevencao`, `resistencia_torneio`).
- **Duração preferida** (`20`, `30`, `45`, `60 min`), **Meta de salto (cm)** e **Notas**.
- **Edição dia-a-dia (`Seg`–`Dom`):** escolher entre `CT`, `Treino físico`, `CT + Físico` ou `Recuperar`, **vincular ficha real** criada em `/treinos` e definir rótulo próprio.

O professor do CT segue apenas com publicação no Mural (`Treino`, `Aviso`, `Desafio`) sem editar o plano individual dos alunos.

---

## 5. Turma como Rede Social (WhatsApp + Telegram + GymRats + X)

- **Feed:** posts com foto comprimida no cliente, anexo de treino/jogo concluído, reações (`"Bora!"`, `"Voou"`, `"Tamo junto"`), comentários inline (`comments`) e botão **Compartilhar fora** (Card PNG `1080×1080` via `navigator.share` / download para WhatsApp, Instagram, Telegram e X).
- **Resenha:** chat por sala (CT, Grupo de Amigos ou Dupla) com bolhas e aviso fixado do professor no topo.
- **Ranking:** placar semanal estilo GymRats ordenado por dias ativos na semana, treinos e minutos.
- **Segurança:** denúncia (`moderation_reports`) e bloqueio bidirecional (`user_blocks`) desde o dia 1.
