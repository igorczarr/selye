# Selye — Documentação Completa do Produto & Arquitetura

> **Atualização v4 (Ativa):** O produto foi reposicionado para **Selye Areia** (4 abas: Hoje, Plano, Turma, Eu · calendário de campeonato · dupla com dor privada · Mural do CT). Consulte [SELYE_AREIA.md](./SELYE_AREIA.md) para a arquitetura e decisões vigentes.  
> **Versão base abaixo:** v3 (Mobile-First · Spatial Dual-Shell · PWA + Passkeys + Web Push)  
> **Última atualização:** Janeiro de 2027  
> **Tagline:** *Organizar. Registrar. Acompanhar.*  
> **Tese central:** *Um corpo. Um orçamento de recuperação. Qualquer esporte.*

---

## Sumário

1. [Visão Geral & Tese do Produto](#1-visão-geral--tese-do-produto)
2. [Stack Tecnológica & Arquitetura](#2-stack-tecnológica--arquitetura)
3. [Sistema de Design & Dual-Shell Mobile](#3-sistema-de-design--dual-shell-mobile)
4. [PWA, Login Biométrico (Face ID / Digital) e Web Push](#4-pwa-login-biométrico-face-id--digital-e-web-push)
5. [Motores de Inteligência e Domínio (`src/core/`)](#5-motores-de-inteligência-e-domínio-srccore)
6. [Mapa Completo de Rotas, APIs e Server Actions](#6-mapa-completo-de-rotas-apis-e-server-actions)
7. [Modelo de Dados (51 Tabelas — PostgreSQL / Drizzle)](#7-modelo-de-dados-51-tabelas--postgresql--drizzle)
8. [Segurança, RBAC e Privacidade (LGPD)](#8-segurança-rbac-e-privacidade-lgpd)
9. [Operação, Variáveis de Ambiente, Testes e Deploy](#9-operação-variáveis-de-ambiente-testes-e-deploy)

---

## 1. Visão Geral & Tese do Produto

O **Selye** é uma plataforma de gestão física pessoal e multimodal inspirada no conceito de **Energia Adaptativa (EA)** de **Hans Selye** (Síndrome Geral da Adaptação, 1938/1956). Em vez de tratar corrida, musculação, vôlei de praia, ciclismo ou futebol como silos isolados, o sistema unifica o custo fisiológico e o orçamento de recuperação de qualquer atividade sobre o mesmo corpo.

### Filosofia: Cérebro Científico Invisível, Interface Direta e Calma
A plataforma foi desenhada sob uma separação rígida entre **inteligência de servidor** e **experiência de uso**:
- **No servidor (`src/core/`):** motores estatísticos e fisiológicos avaliam prontidão, fadiga aguda/crônica (ACWR), carga interna (Foster), energia adaptativa individual, transferência de fortalecimento por modalidade, interferência semanal e adesão a hábitos.
- **Na tela (especialmente no Mobile):** o usuário **não recebe aulas técnicas nem jargão**. A interface entrega uma leitura limpa e acionável em segundos (*"Treine forte hoje"*, *"Ritmo moderado hoje"*, *"Dia de recuperar"*), check-in rápido de 1 toque, execução direta do treino e marcação simples de hábitos.

### Limites Éticos e Privacidade
- **Não é diagnóstico médico:** o Selye apoia autoconhecimento, consistência e gestão de hábitos esportivos.
- **Privacidade por padrão:** medidas corporais (`body_metrics`) são estritamente privadas por padrão (`visibility = "private"`), nunca expostas no perfil público.
- **Portabilidade LGPD:** o usuário pode exportar seus dados em formato JSON pela aba **Eu** (`/perfil`), e consentimentos são registrados em `consent_records`.
- **Sem dark patterns:** notificações respeitam silêncio noturno padrão (`22h–07h`) e a linguagem não pune ausências.

---

## 2. Stack Tecnológica & Arquitetura

| Camada | Tecnologia | Versão (`package.json`) | Papel |
|---|---|---|---|
| **Framework Web** | Next.js (App Router, Turbopack) | `16.4.5` | SSR, RSC, `cacheComponents`, `partialPrefetching` |
| **UI & Linguagem** | React / TypeScript | `19.3.0` / `^5` | Componentes cliente/servidor e tipagem estrita |
| **Estilização** | Tailwind CSS + PostCSS (`@tailwindcss/turbopack`) | `^4` | Tokens `@theme inline`, temas claro/escuro |
| **Ícones** | `lucide-react` | `^1.72.0` | Biblioteca única de ícones |
| **Banco de Dados** | Neon PostgreSQL (`@neondatabase/serverless`) | `^1.2.0` | Postgres serverless HTTP/WebSocket |
| **ORM & Migrações** | Drizzle ORM / Drizzle Kit | `^0.45.4` / `^0.31.11` | Schema tipado em TS e migrações SQL |
| **Autenticação** | Clerk (`@clerk/nextjs`) | `^7.10.0` | Sessão, OAuth, e-mail/senha, RBAC |
| **Biometria** | `@simplewebauthn/server` & `@simplewebauthn/browser` | WebAuthn Passkeys | Face ID / Touch ID / Digital / Windows Hello |
| **Push Notifications** | `web-push` | VAPID | Notificações Web Push nativas |
| **Processamento de Imagem** | `sharp` | local | Geração dos ícones PNG mobile/maskable |
| **E-mail Transacional** | Resend (`resend-client.ts`) | API HTTP | Panorama diário e alertas opcionais |
| **Catálogo Externo** | API Ninjas & YouTube Search | API HTTP | Exercícios, músculos e vídeos de referência |
| **Testes** | `tsx --test` (`node:test`) | `^4.23.15` | 139 testes unitários em 34 suites |

### Arquitetura em Camadas

```mermaid
flowchart TD
    U["Usuario (PWA Mobile <1024px / Desktop >=1024px)"] --> P["src/proxy.ts (Clerk Middleware + RBAC de borda)"]
    P --> R["App Router (23 paginas SSR/RSC) + 8 API Routes"]
    R --> A["Server Actions (19 modulos em src/actions/)"]
    A --> C["Motores de Dominio Puros (src/core/ — 17 dominios)"]
    R --> C
    A --> D["Drizzle ORM (src/db/index.ts)"]
    R --> D
    D --> DB["Neon PostgreSQL (51 tabelas)"]
    R --> EXT["Servicos Externos: Clerk | Web Push (VAPID) | Resend | API Ninjas / YouTube"]
```

---

## 3. Sistema de Design & Dual-Shell Mobile

### 3.1 Identidade Visual (Selye v3.0 — *High-Craft Athletic Precision*)
Os tokens vivem em `src/app/globals.css` e suportam tema claro e escuro sem flash (script síncrono `THEME_INIT_SCRIPT` em `src/app/layout.tsx`, chave `localStorage["selye-theme"]`):

| Token | Tema Claro (`:root`) | Tema Escuro (`[data-theme="dark"]`) | Função |
|---|---|---|---|
| `--background` | `#f5f5f0` (Osso) | `#0c1210` (Noite) | Fundo principal |
| `--surface` | `#ffffff` (Branco) | `#151e1b` (Grafite Elevado) | Cartões, folhas e superfícies |
| `--foreground` | `#18221f` (Grafite) | `#f4f5f0` (Osso Claro) | Texto principal |
| `--muted` | `#5c6861` | `#9da8a2` | Rótulos e metadados |
| `--accent-text` | `#3d594b` (Profundo) | `#c7e35b` (Lima) | Destaques textuais |
| `--lima` | `#c7e35b` (Lima Sinal) | `#c7e35b` (Lima Sinal) | Acento único de marca e ação primária |
| `--border` | `#dce2da` | `#26332e` | Linhas e hairlines |

**Tipografia (`next/font/google`):**
- **Display:** `Plus Jakarta Sans` (`600`, `700`, `800`) — títulos de alto contraste (`.t-h1`, `.t-h2`, `.t-h3`).
- **Interface:** `Inter` (`400`, `500`, `600`, `700`) — corpo e controles.
- **Dados/Números:** `IBM Plex Mono` (`400–700`) — `.t-data` com `font-variant-numeric: tabular-nums` para nenhum número pular ao atualizar.

### 3.2 Dual-Shell Adaptativo (`<1024px` vs `>=1024px`)
O Selye não apenas "empilha" o desktop — ele troca o shell inteiro usando `src/hooks/use-viewport.ts` (singleton baseado em `useSyncExternalStore` + `window.matchMedia("(max-width: 1023px)")`, com `getServerSnapshot` retornando `false` para zero hydration mismatch):

- **Desktop (`>=1024px`):** top bar fixa com busca global (`⌘K`), sininho de avisos, contador de streak, menu de perfil/RBAC e dock inferior flutuante (`BottomPill`) com 5 abas (`Hoje`, `Treinar`, `Calendário`, `Evolução`, `Eu`).
- **Mobile (`<1024px`):**
  - **`MobileTopBar` (`src/components/navigation/mobile-top-bar.tsx`):** fundo degradê suave no topo, marca Selye (ou botão circular **Voltar** em sub-rotas), **cápsula espacial central** (`.selye-spatial-capsule`) com 3 abas (`Hoje`, `Treinar`, `Eu` — apenas ícone nas inativas, ícone + rótulo na ativa), notificações e avatar.
  - **FAB flutuante (`52×52px`):** canto inferior direito com `env(safe-area-inset-bottom)` abrindo um `MobileBottomSheet` com ações rápidas (**Registrar atividade** e **Nova ficha**).
  - **Pílula de sessão ativa:** quando há treino em andamento fora de `/`, flutua à esquerda acima da margem segura.
  - **`MobileBottomSheet` (`src/components/ui/mobile-bottom-sheet.tsx`):** portal em `document.body` (`z-[450]`), `rounded-t-[28px]`, `max-h-[88dvh]`, faixa de acento superior `2px`, `pb-safe`, `overscroll-contain`, lock global de scroll com contador, fechamento via `Escape`, suporte a `keepMounted` e auto-close ao trocar de rota.
  - **`MobileRoutinesView` (`src/components/routines/mobile-routines-view.tsx`):** presenter mobile de `/treinos` com cabeçalho aberto, abas flush-underline transparentes (`Semana` | `Todas`), trilho horizontal de dias (`Seg`–`Dom`), lista 2-row compacta com rail lateral semântico `.selye-rail` (`2px`) e folha de detalhes/ações.

### 3.3 Física Mobile (`@media (max-width: 1023px)` em `globals.css`)
- `min-height: 100dvh`, `overflow-x: clip`, `overscroll-behavior-y: contain`.
- `background-attachment: scroll` para rolagem suave no iOS Safari.
- `touch-action: manipulation` e `-webkit-tap-highlight-color: transparent`.
- `input, select, textarea { font-size: 16px !important; }` para impedir auto-zoom do iOS Safari ao focar campos.
- Safe areas calibradas: `.pb-safe`, `.pt-safe`, `.pt-safe-header` (`--mobile-header-safe-top: max(0px, calc(env(safe-area-inset-top, 0px) - 4px))`).
- `viewport` sem travar zoom (`maximumScale` / `userScalable` omitidos) para acessibilidade WCAG 2.2 AA.

### 3.4 Telas Principais no Mobile
- **`Hoje` (`/`):** saudação + data curta, cartão de energia com veredito direto + `%` + botão **Fazer check-in** (abre `MobileBottomSheet` no mobile / `ModalPortal` no desktop), cartão do **Treino de hoje** com botão **Iniciar treino** full-width (`h-12`) e lista de **Hábitos** de 1 toque (`min-h-[48px]`).
- **`Treinar` (`/treinos`):** `MobileRoutinesView` no mobile (seletor de dias, início em 1 toque, detalhes e edição/duplicação/exclusão em sheet) e `RoutinesHub` completo no desktop.
- **`Eu` (`/perfil`):** cards **Face ID / Digital** e **Notificações** no topo, seguidos de hábitos, conquistas, modalidades e medidas corporais privadas + exportação JSON (LGPD).

---

## 4. PWA, Login Biométrico (Face ID / Digital) e Web Push

### 4.1 PWA Instalável (Tela de Início)
- **Ícones PNG oficiais** gerados fielmente a partir de `public/brand/07_icone_app.svg` via `scripts/generate-mobile-icons.ts` (`sharp`):
  - `public/icons/icon-192.png` (`192×192`, opaco `#202A27`)
  - `public/icons/icon-512.png` (`512×512`, opaco `#202A27`)
  - `public/icons/icon-maskable-512.png` (`512×512`, safe zone 80% centralizada para Android)
  - `public/icons/apple-touch-icon.png` e `src/app/apple-icon.png` (`180×180`, opaco — exigência do iOS Safari)
- **Manifesto (`src/app/manifest.ts`):** `display: "standalone"`, `orientation: "portrait"`, `start_url: "/"`, `background_color: "#0C1210"`, `theme_color: "#202A27"`.
- **Service Worker Push-Only (`public/sw.js`):** registrado por `src/components/pwa/pwa-bootstrap.tsx`. Não intercepta `fetch` (evita cache obsoleto de dados/sessão); apenas exibe notificações `push` e foca/navega a janela existente em `notificationclick`.
- **Headers HTTP (`next.config.ts`):** `/sw.js` servido com `Cache-Control: no-cache, no-store, must-revalidate` e `Service-Worker-Allowed: /`; `/manifest.webmanifest` com `application/manifest+json; charset=utf-8`.

### 4.2 Login Biométrico (Face ID / Touch ID / Digital via WebAuthn Passkeys)
Permite autenticar direto dentro do app instalado na Home Screen sem digitar senha, integrado ao Clerk:

```mermaid
sequenceDiagram
    participant U as Dispositivo (iOS/Android)
    participant API as /api/auth/passkey/*
    participant DB as Neon (user_passkeys)
    participant CK as Clerk Backend

    Note over U,DB: 1. Cadastro (usuario autenticado em Eu)
    U->>API: POST /register/options
    API-->>U: Opcoes WebAuthn + cookie HttpOnly HMAC (5 min)
    U->>U: Face ID / Digital (platform authenticator)
    U->>API: POST /register/verify
    API->>DB: Salva credentialId, publicKey, counter, deviceName

    Note over U,CK: 2. Login futuro
    U->>API: POST /login/options
    API-->>U: Challenge + cookie HttpOnly HMAC (5 min)
    U->>U: Face ID / Digital
    U->>API: POST /login/verify
    API->>DB: Verifica assinatura + incrementa counter (anti-replay)
    API->>CK: signInTokens.createSignInToken(clerkUserId, 60s)
    API-->>U: { ok: true, ticket, url }
    U->>CK: signIn.create(strategy: "ticket") + setActive (fallback: url)
```

- **Helpers & testes:** `src/core/auth/passkey-helpers.ts` (`resolveWebAuthnContext`, `signChallengeToken`, `verifyChallengeToken` com `crypto.timingSafeEqual`, `formatDeviceLabel` em PT-BR).
- **UX de login (`src/components/auth/login-view.tsx` & `auth-shell.tsx`):**
  - No mobile (`<1024px`), **não monta o canvas/pre-loader** (`AntigravityAuthStage`), abrindo instantaneamente sem risco de travamento.
  - Se o aparelho já cadastrou passkey (`src/lib/passkey-client-flag.ts`), exibe o modo **Face ID Only** com botão hero `h-14` e fallback discreto *"Usar e-mail ou Google"*.
  - `PasskeyLoginButton` usa `useClerk()` (sem inscrição em signals `useSignIn()`), carrega `@simplewebauthn/browser` sob demanda no clique e usa `signInToken.url` como fallback automático.
  - Em `AuthFormFallback`, um botão **Recarregar** aparece após `8s` caso o script CDN do Clerk atrase em rede móvel.

### 4.3 Notificações Push (Web Push / VAPID)
- **Biblioteca & envio:** `src/lib/web-push.ts` lê `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `VAPID_SUBJECT`; remove automaticamente assinaturas expiradas (`404`/`410`).
- **Política (`src/core/notifications/push-policy.ts`):** `isWithinQuietHours(hour, start, end)` com silêncio noturno padrão **22h–07h** (suporta virada da meia-noite) e payloads curtos sem jargão (`morning_checkin`, `workout_ready`, `test`).
- **Compatibilidade iOS/iPadOS:** `PushNotificationsCard` detecta `/iPhone|iPad|iPod/` e iPadOS 13+ (`/Macintosh/` + `maxTouchPoints > 1`) fora do modo `standalone` e orienta o usuário a tocar em **Compartilhar → Adicionar à Tela de Início**.
- **Rotina diária:** `/api/notifications/daily-digest` envia o resumo por e-mail (Resend) e dispara push respeitando `enabled` e horário silencioso.

---

## 5. Motores de Inteligência e Domínio (`src/core/`)

Todos os módulos de regra de negócio são funções/tipos puros e testáveis, desacoplados de UI e banco:

| Domínio | Arquivos principais | O que faz |
|---|---|---|
| **Energia Adaptativa (ML)** | `ml/adaptive-athlete-engine.ts`, `ml/ea-onboarding-calibrator.ts` | Aprendizado online ponderado no tempo (EW-RLS / Bayesiano) para estimar capacidade pessoal (`personalCapacityEa`), velocidade de recuperação, sensibilidade ao sono/hábitos e efeito de repetição por modalidade (*Repeated Bout Effect*). Calibrado inicialmente pelo onboarding. |
| **Decisão Diária** | `performance/daily-decision.ts`, `performance/condition-arrow.ts` | Combina check-in matinal de 4 dimensões (sono, energia, corpo, foco — inspirado no índice de Hooper), esforço de ontem, orçamento semanal e dias consecutivos em um escore `0–100` e 3 faixas (`green_push`, `yellow_modulate`, `red_recover`). |
| **Carga & ACWR** | `performance/training-load.ts`, `performance/recommendations-engine.ts`, `performance/weekly-rescheduler.ts` | Calcula carga interna (Foster: minutos × RPE), razão aguda:crônica (ACWR) multimodal, orçamento semanal de recuperação e detecta interferências (ex.: perna pesada seguida de pliometria ou jogo no mesmo dia), sugerindo reagendamento em 1 toque. |
| **Modalidades & KPIs** | `modalities/registry.ts`, `modalities/types.ts`, `modalities/backfill.ts`, `modalities/scientific-references.ts`, `kpi/kpi-engine.ts` | Registro declarativo de **10 modalidades core** (`strength`, `running`, `cycling`, `beach_volleyball`, `swimming`, `functional`, `futsal`, `football`, `martial_arts`, `calisthenics`) e modalidades estendidas (`footvolley`, `beach_tennis`, `cross_training`, `pilates`, `mobility`, `walking`, etc.), com KPIs específicos (e1RM Epley, CMJ, FTP, CSS, Yo-Yo IR1, etc.), faixas por nível e referências científicas. |
| **Análise de Fichas** | `routines/routine-effect-analyzer.ts` | Avalia a transferência das fichas de força para a modalidade principal do atleta e identifica lacunas semanais (ex.: falta de potência, ombro ou core; excesso de volume de pernas para corredor). |
| **Planejamento Energético** | `planning/energetic-cycle-planner.ts`, `planning/daily-plan-coach.ts`, `planning/plan-progress.ts` | Gera ciclos periodizados integrando modalidade principal + fortalecimento + compromissos bloqueados, adapta o dia conforme check-in e alerta fases (ex.: polimento / taper). |
| **Execução de Treino** | `workout-engine/timer.ts`, `workout-engine/types.ts` | Cronômetro de sessão e descanso baseado em **timestamps persistidos** (precisão independente de aba em segundo plano / suspensão de JS no celular). |
| **Hábitos Saudáveis** | `habits/healthy-habits-catalog.ts` | Catálogo com 6 eixos (hidratação, sono circadiano, movimento, mente/recuperação, nutrição, personalizado), bônus de EA, streak e adesão de 7 dias. |
| **Consistência** | `consistency/streak-calculator.ts`, `consistency/achievement-rules.ts` | Streaks diários e semanais (semanas ISO iniciando na segunda-feira) e regras de desbloqueio de conquistas sem duplicação. |
| **Integrações & Arquivos** | `integrations/activity-file-parser.ts`, `integrations/activity-classifier.ts`, `integrations/dedupe.ts` | Parser real de `.GPX` (distância Haversine), `.TCX`, `.JSON` e `.CSV`; classificação automática entre `serious`, `complementary` e `casual`; deduplicação de treinos importados. |
| **Catálogo de Exercícios** | `catalog/api-ninjas-adapter.ts`, `catalog/exercise-categories.ts`, `catalog/exercise-media.ts` | Classificação por grupo/categoria, conversão segura de URLs do YouTube, tradução de músculos/equipamentos/nível para PT-BR. |
| **Social & Rede** | `social/text-parser.ts`, `network/moderation-rules.ts` | Parser de hashtags/menções com acentos PT-BR, trending de 7 dias e regras de bloqueio/moderação. |
| **Notificações** | `notifications/coach-alerts.ts`, `notifications/notification-templates.ts`, `notifications/resend-client.ts`, `notifications/push-policy.ts` | Priorização de alertas do treinador (`now` / `plan` / `info`), templates HTML de e-mail e política de push. |
| **Editorial & Navegação** | `editorial/daily-quotes.ts`, `navigation/greeting.ts` | Curadoria de frases e contador anual (disponíveis no domínio/poster) e saudação contextual por horário. |
| **Auth / RBAC** | `auth/rbac.ts`, `auth/passkey-helpers.ts` | Resolução de papéis (`athlete`, `coach`, `admin`), regras de acesso por rota e primitivas criptográficas de WebAuthn. |

---

## 6. Mapa Completo de Rotas, APIs e Server Actions

### 6.1 Páginas App Router (23 rotas)

| Grupo | Rotas | Descrição |
|---|---|---|
| **Núcleo Mobile** | `/`, `/treinos`, `/perfil` | Abas **Hoje**, **Treinar** e **Eu** |
| **Gestão de Fichas** | `/treinos/novo`, `/treinos/[id]/editar`, `/treinos/[id]/imprimir` | Criador, editor e versão para impressão |
| **Onboarding** | `/onboarding` | Calibração inicial de modalidade e Energia Adaptativa |
| **Planejamento & Dados** | `/calendario`, `/evolucao`, `/integracoes`, `/performance`, `/analytics` | Calendário energético, histórico/KPIs, importação GPX/TCX/JSON/CSV e redirecionamentos legados |
| **Social & Comunidade** | `/comunidade`, `/comunidade/atletas`, `/comunidade/desafios`, `/comunidade/tag/[tag]`, `/atleta/[username]`, `/equipes` | Feed, descoberta, desafios, tags, perfil público e equipes |
| **Gestão / RBAC** | `/coach`, `/admin` | Painéis restritos para treinadores e administradores |
| **Autenticação** | `/login/[[...login]]`, `/sign-in/[[...sign-in]]`, `/sign-up/[[...sign-up]]` | Login (com Passkey/Face ID), redirect de sign-in e cadastro |

### 6.2 API Routes (8 endpoints)

| Endpoint | Métodos | Auth | Função |
|---|---|---|---|
| `/api/auth/passkey` | `GET`, `DELETE` | Privado | Lista e revoga biometrias do usuário |
| `/api/auth/passkey/register/options` | `POST` | Privado | Gera desafio WebAuthn de cadastro |
| `/api/auth/passkey/register/verify` | `POST` | Privado | Valida e persiste nova passkey |
| `/api/auth/passkey/login/options` | `POST` | Público | Gera desafio WebAuthn de login |
| `/api/auth/passkey/login/verify` | `POST` | Público | Verifica assinatura, atualiza `counter`, emite Clerk `SignInToken` (`ticket` + `url`) |
| `/api/push/subscribe` | `GET`, `POST`, `PATCH`, `DELETE` | Privado | Status, assinatura, preferências de silêncio e remoção de push |
| `/api/push/test` | `POST` | Privado | Envia notificação de teste imediata |
| `/api/notifications/daily-digest` | `GET`, `POST` | Job/Cron | Dispara resumo diário por e-mail e Web Push (respeitando silêncio noturno) |

### 6.3 Server Actions (`src/actions/` — 19 módulos)
`achievements.ts`, `admin.ts`, `catalog.ts`, `challenges.ts`, `coach.ts`, `community.ts`, `evolution.ts`, `habits.ts`, `integrations.ts`, `kpi.ts`, `network.ts`, `notifications.ts`, `performance.ts`, `planning.ts`, `profile.ts`, `routines.ts`, `search.ts`, `teams.ts`, `workout.ts`.

---

## 7. Modelo de Dados (51 Tabelas — PostgreSQL / Drizzle)

Todos os schemas ficam em `src/db/schema/` e são reexportados por `src/db/schema/index.ts`:

| Arquivo de Schema | Tabelas |
|---|---|
| `identity.ts` (4) | `users`, `profiles`, `body_metrics`, `consent_records` |
| `sports.ts` (3) | `sports`, `sport_metrics`, `user_sports` |
| `teams.ts` (4) | `teams`, `team_memberships`, `team_invitations`, `team_groups` |
| `coaching.ts` (3) | `coaches`, `athlete_assignments`, `data_grants` |
| `exercises.ts` (3) | `muscles`, `equipment`, `exercises` |
| `training.ts` (5) | `training_programs`, `program_versions`, `workout_templates`, `template_prescriptions`, `program_assignments` |
| `workout.ts` (4) | `workout_sessions`, `session_exercises`, `set_logs`, `session_metrics` |
| `kpi.ts` (1) | `athlete_kpi_measurements` |
| `habits.ts` (2) | `user_healthy_habits`, `daily_habit_logs` |
| `planning.ts` (3) | `planning_goals`, `calendar_commitments`, `plan_daily_checkins` |
| `consistency.ts` (5) | `activity_events`, `weekly_goals`, `streaks`, `achievements`, `user_achievements` |
| `content.ts` (3) | `daily_messages`, `challenges`, `challenge_participants` |
| `social.ts` (6) | `posts`, `comments`, `reactions`, `follows`, `user_blocks`, `moderation_reports` |
| `notifications.ts` (2) | `notifications`, `notification_preferences` |
| `integrations.ts` (1) | `user_integrations` |
| `mobile.ts` (2) | `user_passkeys`, `push_subscriptions` |

> **Total:** 51 tabelas com migrações aditivas em `drizzle/` (`0000_*.sql` até `0005_nappy_stature.sql`).

---

## 8. Segurança, RBAC e Privacidade (LGPD)

- **Middleware de borda (`src/proxy.ts`):** protege todas as rotas privadas via Clerk. Mantém públicas apenas `/login(.*)`, `/sign-in(.*)`, `/sign-up(.*)`, `/api/webhooks(.*)`, `/api/auth/passkey/login(.*)`, `/icon.svg`, `/apple-icon.png`, `/sw.js`, `/icons(.*)`, `/manifest.webmanifest` e `/brand(.*)`.
- **RBAC em 3 papéis (`src/core/auth/rbac.ts` + `src/lib/auth-role.ts`):** `athlete` (padrão), `coach` (`/coach`) e `admin` (`/admin`). Verificação dupla na borda (claims JWT) e no servidor (`currentUser()` + banco).
- **Segurança WebAuthn:**
  - `userVerification: "required"` e `authenticatorAttachment: "platform"`.
  - Challenge assinado com HMAC-SHA256 (`CLERK_SECRET_KEY`), validado em `crypto.timingSafeEqual`, armazenado em cookie `HttpOnly` + `SameSite=Lax` + `Secure` (em HTTPS), TTL de 5 minutos.
  - Verificação de `expectedOrigin` e `expectedRPID` dinâmicos para funcionar em `localhost` e produção.
  - Atualização de `counter` a cada login para mitigar ataques de replay.
  - `SignInToken` do Clerk com validade curta (`60s`).
- **Segurança de dados:** credenciais exclusivamente em variáveis de ambiente; zero segredos no código cliente; exclusão em cascata (`onDelete: "cascade"`) nas relações por usuário.

---

## 9. Operação, Variáveis de Ambiente, Testes e Deploy

### 9.1 Variáveis de Ambiente (apenas nomes — nunca versione valores reais)

| Variável | Escopo | Finalidade |
|---|---|---|
| `DATABASE_URL` | Servidor | Connection string do Neon PostgreSQL |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Cliente/Servidor | Chave pública do Clerk |
| `CLERK_SECRET_KEY` | Servidor | Chave secreta do Clerk (também assina challenges WebAuthn) |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` / `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Cliente | Rotas `/login` e `/sign-up` |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL` / `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL` | Cliente | Destino pós-auth (`/`) |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Cliente/Servidor | Chave pública VAPID para Web Push |
| `VAPID_PRIVATE_KEY` | Servidor | Chave privada VAPID para envio de Push |
| `VAPID_SUBJECT` | Servidor | Contato VAPID (`mailto:suporte@selye.vrtice.com.br`) |
| `RESEND_API_KEY` / `RESEND_FROM_DOMAIN` / `RESEND_FROM_EMAIL` | Servidor | Envio de e-mails via Resend |
| `API_NINJAS_KEY` / `YOUTUBE_API_KEY` | Servidor | Enriquecimento do catálogo de exercícios |
| `NEXT_PUBLIC_APP_URL` / `ACTIVE_USER_EMAIL` | App | URL base e e-mail ativo de fallback/dev |

### 9.2 Ponto Crítico de Deploy na Vercel (Clerk Production vs Development)
- Chaves **Production (`pk_live_...`)** do Clerk carregam `clerk.browser.js` de `clerk.<seu-domínio>`. Elas **exigem domínio próprio verificado com CNAME** (ex.: `selye.vrtice.com.br`) — **não funcionam** em `*.vercel.app` (causa `ERR_CONNECTION_CLOSED` e skeleton infinito no login).
- Para rodar temporariamente em `selye.vercel.app`, utilize chaves **Development (`pk_test_...` / `sk_test_...`)** que carregam de `*.clerk.accounts.dev`.
- Sempre que alterar qualquer variável `NEXT_PUBLIC_*` na Vercel, faça um **Redeploy** para recompilar o bundle cliente.
- No iPhone/iPad, **Face ID / Digital** e **Web Push** exigem **HTTPS** e o app adicionado à **Tela de Início** (`Compartilhar → Adicionar à Tela de Início`).

### 9.3 Comandos Úteis

```bash
# Ambiente local
npm run dev

# Testes unitários (139 testes em 34 suites)
npm test

# Verificação de tipos e build de produção
npx tsc --noEmit
npm run build

# Banco de dados (Drizzle)
npm run db:generate
npm run db:migrate

# Regenerar ícones mobile PNG a partir de public/brand/07_icone_app.svg
npx tsx scripts/generate-mobile-icons.ts

# Gerar novo par de chaves VAPID (localmente)
npx web-push generate-vapid-keys
```
