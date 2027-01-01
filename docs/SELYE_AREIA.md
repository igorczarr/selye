# Selye Areia — Arquitetura & Produto Consolidados (v4)

> **Tese:** *O atleta marca o campeonato, e o app e a dupla o levam até lá.*  
> **Assinatura:** *Voe na areia.*  
> **Esportes:** Futevôlei e Vôlei de Praia.  
> **Atualizado em:** Janeiro de 2027.

---

## 1. Experiência em 4 Abas

A regra é **uma decisão por tela**:

| Aba | Rota | O que tem |
| --- | --- | --- |
| **Hoje** | `/` | O que fazer hoje, check-in rápido (2 toques + dor privada) e como está a dupla |
| **Plano** | `/plano` | Contagem regressiva, fases de trás para frente até o campeonato e semana encaixada com o CT |
| **Turma** | `/turma` | Dupla fechada e Mural do CT (publicações e reações) |
| **Eu** | `/perfil` | Salto (vídeo em câmera lenta + card), jogos (20s) e ajustes (biometria, avisos, dor privada, LGPD) |

No primeiro acesso (`/onboarding`), 4 passos curtos: esporte → data do próximo campeonato → dias em que já treina na areia → convite para a dupla.

Rotas legadas (`/calendario`, `/equipes`, `/comunidade`) redirecionam para `/plano` e `/turma`, sem apagar os módulos antigos do repositório.

---

## 2. Calendário de Campeonato (De Trás para Frente)

| Fase | Janela | Foco |
| --- | --- | --- |
| **Base** | 8 semanas ou mais antes | Força e tolerância a salto |
| **Potência** | 3 a 7 semanas antes | Pliometria e velocidade |
| **Hora de afinar** | 7 a 14 dias antes | Menos volume, mantendo a intensidade |
| **Véspera** | 1 a 2 dias antes | Ativação leve e descanso |

- **Prazo curto:** começa na fase que couber, sem tentar compensar volume.
- **Prioridade:** campeonato `principal` afina mais forte que `preparatorio`.
- **Dor relatada:** adapta automaticamente o treino (ombro, lombar, quadril/coxa, joelho) ou troca por descanso leve quando trava o treino, com orientação de avaliação profissional.
- **Revisão humana:** os prazos e treinos são explicitamente um ponto de partida para o preparador físico revisar.

**Dupla:** cada um tem seu plano, dividindo a contagem regressiva. Um vê apenas se o outro **treinou**, **ajustou** ou **descansou**. **A dor nunca é exposta.**

---

## 3. Papel do Professor do CT (Decisão Arquitetural Fechada)

**Na v1, o professor do CT apenas publica no Mural (`treino`, `aviso`, `desafio`) — sem editar o plano individual dos alunos.**

Por quê:
1. **Privacidade da dor:** o plano individual se autoajusta à dor privada do atleta; edição direta criaria conflito ou vazamento indireto.
2. **Escala na areia:** publicar 1 treino/aviso para a turma leva segundos; ajustar dezenas de calendários recria o atrito de planilha.
3. **Evolução limpa:** se houver demanda por acompanhamento 1:1 no futuro, ele deve usar `data_grants` com consentimento explícito do atleta, separado do Mural do CT.

---

## 4. Turma & Ordem de Construção

1. **Etapa 1 (concluída):** Calendário de campeonato, plano adaptativo e dupla fechada com privacidade de dor.
2. **Etapa 2 (concluída):** Mural do CT com reações (`"Bora!"`, `"Voou"`, `"Tamo junto"`), denúncia (`moderation_reports`) e bloqueio (`user_blocks`) desde o primeiro dia.
3. **Etapa 3 (próxima):** **Resenha** (chat em tempo real fechado por convite), ativada depois que houver turmas ativas no Mural.

Sem feed público nem mensagem privada entre desconhecidos.

---

## 5. Tom de Voz & Notificações

Palavras da casa: **dupla, CT, campeonato, afinar, voar**.

| Em vez de | Selye Areia diz |
| --- | --- |
| Prontidão 42% | Hoje pega leve |
| Carga elevada | Semana puxada |
| Você perdeu sua sequência | Bora retomar? Seu plano já se ajustou |
| Taper | Hora de afinar |
| Usuários da equipe | Sua turma |

- **Notificações automáticas:** máximo de **1 por dia**, silêncio das **22h às 7h**.
- **Momentos:** antes do treino (`"15 min de ombro antes da quadra?"`), dupla (`"Rafa fez o treino. Falta o seu."`), marco (`"Faltam 14 dias. Começa a afinar."`), depois do jogo (`"Como foi? Registra em 20 segundos."`).
- **Chat/CT:** notifica apenas em aviso do professor (e menção quando a Resenha entrar).
- **Segurança:** notificação da dupla pode ser desligada em **Eu → Ajustes**, e nenhuma notificação mostra dor na tela bloqueada.

---

## 6. Mapeamento Técnico (Zero DDL Destrutivo)

As novas capacidades de areia operam integralmente sobre as 51 tabelas Drizzle já migradas (`0000`–`0005`), sem alterar colunas existentes:

| Objeto Selye Areia | Tabela existente | Detalhe |
| --- | --- | --- |
| Campeonato & rotina CT | `planning_goals` | `mode = "competition"`, metadata tipada `areia_v1` em `notes` |
| Check-in & dor privada | `body_metrics` | `metricType = "areia_checkin"`, `visibility = "private"` |
| Dupla & CT | `teams`, `team_memberships`, `team_invitations` | Slugs `dupla-*` (máx. 2) e `ct-*` |
| Mural, reações, segurança | `posts`, `reactions`, `user_blocks`, `moderation_reports` | `ct_workout`, `ct_notice`, `ct_challenge`; reações `bora`, `voou`, `tamo_junto` |
| Salto (`g·t²/8`) | `athlete_kpi_measurements` | `kpiKey = "cmj_height_cm"`, vídeo processado localmente |
| Diário de jogo (20s) | `workout_sessions`, `activity_events` | `sessionArchetypeCode = "sand_match"` |
| Preferência de aviso dupla | `notification_preferences` | `category = "dupla"`, `channelPush` |

### Módulos principais
- Domínio puro + TDD (`src/core/areia/`): `types.ts`, `championship-planner.ts`, `daily-prescription.ts`, `jump-calculator.ts`, `sand-voice.ts`, `sand-notifications.ts`.
- Server Actions (`src/actions/`): `areia-types.ts`, `areia-plan.ts`, `areia-dupla.ts`, `areia-turma.ts`, `areia-eu.ts`.
- UI (`src/components/areia/`): `areia-onboarding-wizard.tsx`, `areia-hoje-view.tsx`, `areia-plano-view.tsx`, `areia-turma-view.tsx`, `areia-eu-view.tsx`, `jump-analyzer-card.tsx`.
