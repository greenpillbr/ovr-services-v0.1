# OVR Services — Avaliador de Serviços Comunitários GPBRV

A full-stack Next.js application for evaluating community service proposals using modal linguistics theory. Members submit service descriptions; the LLM extracts and classifies modal verbs; a deterministic formula scores and categorizes the proposal. Admins manage users and configure the LLM via a control center.

[Continue developing on v0 →](https://v0.app/chat/projects/prj_9TqMdsfrrtsZbzVoFKw3tuEbMGpJ)

---

## Table of Contents

1. [High-Level Architecture](#1-high-level-architecture)
2. [Tech Stack](#2-tech-stack)
3. [Project Structure](#3-project-structure)
4. [Database Schema](#4-database-schema)
5. [Authentication](#5-authentication)
6. [The Evaluator Flow](#6-the-evaluator-flow)
7. [Modal Linguistics Logic](#7-modal-linguistics-logic)
8. [LLM Integration](#8-llm-integration)
9. [Server Actions](#9-server-actions)
10. [Admin Control Center](#10-admin-control-center)
11. [UI Design System](#11-ui-design-system)
12. [Environment Variables](#12-environment-variables)
13. [Local Development](#13-local-development)
14. [Key Design Decisions](#14-key-design-decisions)

---

## 1. High-Level Architecture

```
Browser
  │
  ├─ /avaliador  (multi-step evaluator)
  │     └─ AppContext  (React state machine for the 5-step flow)
  │           ├─ Step 1: user inputs service name + description
  │           ├─ Step 2: POST /api/extrair-verbos → LLM classifies verbs
  │           ├─ Step 3: modal signature calculated client-side
  │           ├─ Step 4: category scores calculated client-side
  │           └─ Step 5: results saved to DB via Server Action
  │
  ├─ /dashboard  (user's evaluation history)
  │
  ├─ /admin  (admin-only control center)
  │     └─ AdminDashboard  (5 tabs: Usuários / Avaliações / Verbos / LLM / Revisar)
  │
  └─ /api/extrair-verbos  (LLM API route)
        └─ reads llmConfig from DB
              └─ calls openai/gpt-4o-mini × 2 in parallel (Promise.allSettled)
                    ├─ Call 1: modal verb extraction  (critical path, user-facing)
                    └─ Call 2: semantic analysis      (admin-only, graceful degradation)

Neon (PostgreSQL)
  ├─ user, session, account, verification  (Better Auth tables)
  ├─ walletAddress                         (SIWE/Celo wallet links)
  ├─ avaliacao                             (evaluation results + semantic analysis)
  └─ llmConfig                             (singleton — prompt, verb count, canonical doc)
```

---

## 2. Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript 5 |
| Database | Neon (serverless PostgreSQL) |
| ORM | Drizzle ORM |
| Auth | Better Auth v1 (email+password + SIWE/Celo) |
| LLM | Vercel AI SDK v6 (`ai`) via Vercel AI Gateway |
| LLM Model | `openai/gpt-4o-mini` |
| Styling | Tailwind CSS v3 + neumorphic design system |
| Animations | Framer Motion |
| Icons | Lucide React |
| UI Primitives | Radix UI (via shadcn/ui) |
| Web3 | wagmi v3 + viem v2 + WalletConnect |
| Validation | Zod |

---

## 3. Project Structure

```
/
├── app/
│   ├── actions/
│   │   ├── admin.ts              # Admin-only server actions (user mgmt, LLM config, evaluations)
│   │   └── avaliacoes.ts         # User-facing server actions (save, list, delete)
│   ├── admin/
│   │   └── page.tsx              # RSC: fetches all data in parallel, renders AdminDashboard
│   ├── api/
│   │   ├── auth/[...all]/        # Better Auth catch-all route
│   │   └── extrair-verbos/       # LLM verb extraction POST endpoint
│   ├── avaliador/
│   │   ├── page.tsx              # Evaluator entry point (wraps AppProvider)
│   │   └── steps/
│   │       ├── step1-descricao.tsx
│   │       ├── step2-verbos.tsx   # Calls LLM, stores semantic analysis silently in context
│   │       ├── step3-assinatura.tsx
│   │       ├── step4-categorias.tsx
│   │       └── step5-resumo.tsx   # Persists to DB on mount, shows result
│   ├── dashboard/
│   │   └── page.tsx              # User's evaluation history
│   └── layout.tsx                # Root layout: fonts, providers, metadata
│
├── components/
│   ├── admin-dashboard.tsx        # Full admin control center (5 tabs, ~1150 lines)
│   ├── neumorphic-card.tsx        # Base neumorphic card primitive
│   ├── neumorphic-button.tsx      # Base neumorphic button primitive
│   ├── neumorphic-input.tsx       # Base neumorphic input primitive
│   ├── step-indicator.tsx         # Numbered step progress bar
│   └── ...                        # Other shared UI components
│
├── lib/
│   ├── auth.ts                    # Better Auth config (SIWE plugin, Celo, cookie settings)
│   ├── auth-client.ts             # Client-side Better Auth instance
│   ├── constants.ts               # ADMIN_EMAIL — single source of truth
│   ├── context.tsx                # AppContext: evaluator state machine + typed mutators
│   ├── db/
│   │   ├── index.ts               # Drizzle + Neon connection
│   │   └── schema.ts              # All Drizzle table definitions
│   ├── session.ts                 # requireAuth() / requireAdmin() guard helpers
│   ├── types.ts                   # Interfaces + pure scoring formula functions
│   └── utils.ts                   # cn() Tailwind class merger
│
└── v0_plans/
    └── clear-design.md            # Active implementation plan
```

---

## 4. Database Schema

All tables are defined in `lib/db/schema.ts` using Drizzle ORM against Neon PostgreSQL. Schema changes are applied as raw `ALTER TABLE` statements (no migration folder).

### `user`
Better Auth's user table, extended with custom fields:
- `organizacao` — optional organization name
- `role` — `"user"` | `"admin"` (auto-assigned on signup by `databaseHooks` based on `ADMIN_EMAIL`)
- `banned` + `banReason` — admin-controlled ban system

### `session`, `account`, `verification`
Standard Better Auth tables for session management.

### `walletAddress`
Links Ethereum/Celo wallet addresses to users via SIWE. Stores `address`, `chainId`, and `isPrimary` flag.

### `avaliacao`
The core record — one row per completed evaluation:

| Column | Type | Notes |
|---|---|---|
| `id` | text | UUID primary key |
| `userId` | text | FK → user (cascade delete) |
| `nomeServico` | text | Service name |
| `descricao` | text | Full description submitted by user |
| `categoriaPrincipal` | text | Winning category (Provisão/Suporte/Cultura/Regulação) |
| `scores` | jsonb | `{ provisao, suporte, cultura, regulacao, hibrido[] }` |
| `assinaturaModal` | jsonb | `{ deontico: {forte, fraco}, epistemico, dinamico }` |
| `verbos` | jsonb | `VerbAnalysis[]` — the classified verb list |
| `alertaGovernanca` | text | Hybrid category warning, or null |
| `analiseSemantica` | jsonb | **Admin-only** deep semantic analysis from LLM Call 2 |
| `ambiguidadeNivel` | text | `'low'` \| `'medium'` \| `'high'` |
| `requiresHumanReview` | boolean | Flagged for admin review queue |

### `llmConfig`
A **singleton row** (`id = 'default'`) edited by admins from the LLM tab:

| Column | Type | Notes |
|---|---|---|
| `systemPrompt` | text | Full system prompt sent to the LLM on every call |
| `numVerbos` | integer | Ideal verb count; injected as `{NUM_VERBOS}` in the prompt |
| `docCanonica` | text | Canonical reference documentation appended to the prompt |
| `docCanonicaUpdatedAt` | timestamp | When the canonical doc was last replaced |
| `updatedBy` | text | FK → user who last saved |

---

## 5. Authentication

Handled by **Better Auth** (`lib/auth.ts`) with two sign-in methods.

### Email + Password
Standard credential auth. On user creation, `databaseHooks.user.create.before` checks if the email matches `ADMIN_EMAIL` (`lib/constants.ts`) and auto-assigns `role: "admin"`. There is only one privileged email — changing it requires updating that constant and redeploying.

### SIWE (Sign-In With Ethereum) — Celo
The `siwe` Better Auth plugin allows wallet-based login. Signatures are verified against **Celo mainnet** using a `viem` public client at `https://forno.celo.org`. Anonymous SIWE is enabled so users can sign in with only a wallet (no email required).

### Guard Helpers (`lib/session.ts`)
- `requireAuth()` — throws redirect if unauthenticated
- `requireAdmin()` — throws redirect if not `role: "admin"`

Both are called at the top of RSC pages and server actions to protect routes.

### Cookie Settings
In development (HTTP), `secure: false` + `sameSite: "lax"` is forced to prevent browsers silently dropping cookies. On Vercel (HTTPS), Better Auth defaults apply automatically.

---

## 6. The Evaluator Flow

The evaluator is a **5-step multi-page form** at `/avaliador`. All state lives in `AppContext` (`lib/context.tsx`) — a single `EvaluatorState` object with typed mutator functions. No URL-based navigation between steps; `currentStep` is an integer in state.

```
Step 1 — Descrição
  User fills in service name and description.
  setProposal({ nome, descricao }) → nextStep()

Step 2 — Verbos
  POST /api/extrair-verbos with { descricao }
  → setVerbos(verbos[])                                    [shown to user]
  → setAnaliseSemantica(analise, ambiguidade, needsReview) [silent, admin-only]
  User can add or remove verbs manually before proceeding.
  → nextStep()

Step 3 — Assinatura
  calcularAssinatura()
  Counts verbs by (tipo × forca) into a 3×2 ModalSignature matrix.
  Displayed as a visual breakdown to the user.
  → nextStep()

Step 4 — Categorias
  calcularCategoria()
  Applies scoring formulas → CategoryScores + categoriaPrincipal + alertaGovernanca.
  Shown as a ranked bar chart.
  → nextStep()

Step 5 — Resumo
  On component mount: salvarAvaliacao(all state) via Server Action.
  Displays the full result. resetEvaluator() on "Nova avaliação".
```

Steps 3 and 4 are **entirely client-side** — pure deterministic math, no network calls.

---

## 7. Modal Linguistics Logic

The scoring system is based on **modal linguistics theory**. Every verb extracted by the LLM is classified along two axes:

- **Tipo**: `deontico` (obligation/permission) | `epistemico` (knowledge/belief) | `dinamico` (concrete action/capability)
- **Forca**: `forte` (imperative, categorical) | `fraco` (facultative, tentative)

### Modal Signature (Step 3)

After verb classification, verbs are counted into a 3×2 matrix:

```
{
  deontico:   { forte: N, fraco: N },
  epistemico: { forte: N, fraco: N },
  dinamico:   { forte: N, fraco: N }
}
```

### Category Scoring Formulas (`lib/types.ts`)

```
Provisão  = (Din_forte × 3.0) + (Din_fraco × 1.0) − (Deo_forte × 0.5)
Suporte   = (Epi_forte × 2.0) + (Epi_fraco × 1.0) + (Din_fraco × 0.5)
Cultura   = (Epi_forte × 2.0) + (Epi_fraco × 1.5) + (Deo_fraco × 0.5)
Regulação = (Deo_forte × 3.0) + (Deo_fraco × 1.0) + (Epi_forte × 0.5)
```

### Category Classification (Step 4)

The highest score wins (`categoriaPrincipal`). If any other category is within 10 points of the winner, it is added to `hibrido[]` and a governance alert is generated. The alert is stored as text and shown to admins.

### What Each Category Signals

| Category | Linguistic signature | Practical meaning |
|---|---|---|
| Provisão | Strong dynamic verbs | Concrete delivery of goods or services |
| Suporte | Epistemic + weak dynamic | Education, capacity building, knowledge transfer |
| Cultura | Strong + weak epistemic, weak deontic | Cultural/identity work, community building |
| Regulação | Strong deontic verbs | Rules, norms, enforcement, governance |

---

## 8. LLM Integration

### Endpoint: `POST /api/extrair-verbos`

Receives `{ descricao: string }` and returns classified verbs plus optional semantic analysis.

**Full flow:**

1. **Load config** (`loadConfig()`) — reads `systemPrompt`, `numVerbos`, `docCanonica` from the `llmConfig` DB row. Falls back to hardcoded defaults if the row does not exist.
2. **Inject `{NUM_VERBOS}`** — replaces the placeholder in the system prompt with the configured integer.
3. **Inject canonical doc** — if `docCanonica` is set, it is appended to the prompt as a clearly delimited `# DOCUMENTAÇÃO CANÔNICA DE REFERÊNCIA` block, instructing the model to treat it as authoritative.
4. **Two parallel LLM calls** via `Promise.allSettled`:
   - **Call 1 (critical)** — modal verb extraction using `verbSchema` (Zod). Returns `verbos[]` to the user. If this call fails, the route returns a 500 with an empty array.
   - **Call 2 (optional)** — deep semantic analysis using `analiseSemanticaSchema` (Zod). Returns explicit/implicit verb breakdown, per-category confidence, and ambiguity flag. If this call fails, it is logged and the response still returns verbos from Call 1.
5. **Ambiguity detection** — if `ambiguidadeDetectada` is true and multiple categories are identified, `ambiguidadeNivel` is set to `'high'` and `requiresHumanReview` is set to `true`.
6. **Return** `{ verbos, analiseSemantica, ambiguidadeNivel, requiresHumanReview }`.

### Why Two Calls Instead of One

The semantic analysis schema is large and nested. Separating it from the verb extraction call means a schema validation failure or token limit on the semantic side never blocks the user from receiving their verbs. The two calls run in parallel so there is no latency penalty.

### Zod Output Schemas

- **`verbSchema`** validates `{ verbos: [{ infinitivo, tipo, forca }] }`
- **`analiseSemanticaSchema`** validates explicit verbs, implicit verbs (each with `objeto`, `resultado`, `evidencia`), per-category confidence scores, and `ambiguidadeDetectada`

### Default System Prompt

The default prompt (`DEFAULT_SYSTEM_PROMPT` in the route file) is used as fallback when no DB config exists. It instructs the model to extract both explicit verbs (literally present in the text) and implicit verbs (inferred from nouns like "capacitação" → "capacitar"), classify each by tipo and forca, and aim for 4–`{NUM_VERBOS}` verbs per service.

### Canonical Documentation

When `docCanonica` is set in `llmConfig`, it is appended to every system prompt in a delimited block. This gives the model authoritative reference material — custom verb dictionaries, local definitions, classification rules — without redeployment. Admins update it from the LLM tab.

---

## 9. Server Actions

All data mutations use Next.js Server Actions. No REST endpoints exist for writes.

### `app/actions/avaliacoes.ts` (user-scoped)

| Action | Description |
|---|---|
| `salvarAvaliacao(input)` | Insert a new evaluation (requires active session; `userId` taken from session) |
| `getMinhasAvaliacoes()` | List the current user's evaluations, ordered by date |
| `deletarAvaliacao(id)` | Delete own evaluation (query scoped by `userId` — no cross-user deletion) |

### `app/actions/admin.ts` (admin-only — all guarded by `requireAdminUser()`)

| Action | Description |
|---|---|
| `listarUsuarios()` | All users with per-user evaluation counts |
| `avaliacoesDoUsuario(userId)` | All evaluations for a specific user |
| `contarAvaliacoes()` | Total evaluation count across all users |
| `listarTodasAvaliacoes()` | All evaluations joined with user name/email |
| `listarAvaliacoesParaRevisao()` | Evaluations where `requiresHumanReview = true` |
| `marcarParaRevisao(id)` | Set `requiresHumanReview = true`, `ambiguidadeNivel = 'high'` |
| `definirRole(userId, role)` | Promote/demote a user (protected: cannot alter `ADMIN_EMAIL` account) |
| `definirBanimento(userId, ban, reason)` | Ban or unban a user |
| `removerUsuario(userId)` | Hard delete a user (cascade) |
| `getLlmConfig()` | Get current LLM config row, falling back to hardcoded defaults |
| `saveLlmConfig(prompt, numVerbos)` | Upsert system prompt and verb count (validates: prompt ≥ 20 chars, numVerbos 1–50) |
| `saveDocCanonica(doc)` | Upsert canonical documentation (validates: if non-empty, ≥ 10 chars) |

---

## 10. Admin Control Center

The admin page (`/admin`) is a **React Server Component** that fetches all required data in parallel via `Promise.all` and passes it as props to the `AdminDashboard` client component (`components/admin-dashboard.tsx`).

### Tabs

**Usuários**
User table with live search and filter tabs (Todos / Admins / Usuários / Banidos). Each row has an overflow menu (promote to admin, ban/unban, delete). Clicking a user opens a modal showing all their evaluations with expandable details.

**Avaliações**
Global corpus of all evaluations across all users. Searchable by service name; filterable by category and governance alert status. Each row has a `...` overflow menu with "Colocar em revisão" — which calls `marcarParaRevisao` and shows an amber "Em revisão" pill locally (optimistic update, no full reload).

**Verbos**
Aggregates the `verbos` JSONB column client-side across all evaluations to produce a verb catalog: frequency, type (deontico/epistemico/dinamico), force (forte/fraco), and how many distinct services each verb appears in. A distribution bar at the top shows the percentage breakdown by type.

**LLM**
Three independently saveable sections:
1. Canonical documentation (textarea, monospace) — saved via `saveDocCanonica`, tracked with a "last updated" timestamp
2. Verb count (number input, 1–50) — saved via `saveLlmConfig`
3. System prompt (large monospace textarea, character counter) — saved via `saveLlmConfig`

Each section has its own Save/Discard buttons with dirty-state detection.

**Revisar**
Lists evaluations where `requiresHumanReview = true`. Color-coded ambiguity badges (Alta/Média/Baixa). Expandable cards show full semantic analysis, verb chips colored by type, and category scores — the complete picture the admin needs to make a human judgment.

---

## 11. UI Design System

The app uses a **neumorphic design language** — soft extruded shadows on a light blue-gray base to simulate physical depth.

### Core Shadow Tokens

```
Raised element:  shadow-[8px_8px_20px_#d1d9e6,-8px_-8px_20px_#ffffff]
Pressed/inset:   shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff]
Subtle raised:   shadow-[4px_4px_10px_#d1d9e6,-4px_-4px_10px_#ffffff]
```

### Color Palette

| Role | Value |
|---|---|
| Background | `#f0f3fa` |
| Shadow dark | `#d1d9e6` |
| Shadow light | `#ffffff` |
| Primary accent | `#2d5a27` (GPBRV deep green) |
| Text primary | `gray-800` |
| Text secondary | `gray-500` |
| Text muted | `gray-400` |

### Core Primitives

- `neumorphic-card.tsx` — raised container, `onClick` optional
- `neumorphic-button.tsx` — raised button with active press state, supports `variant="secondary"`
- `neumorphic-input.tsx` — inset text field

### Animation Conventions (Framer Motion)

- Page/modal entry: `opacity 0→1, y -8→0, scale 0.96→1`
- List items: staggered `y 10→0` with `delayChildren`
- Dropdown menus: `scale 0.92→1, opacity 0→1`
- `AnimatePresence` wraps all conditional renders for exit animations

### Step Indicator

`components/step-indicator.tsx` renders the numbered progress bar at the top of the evaluator. Completed steps show a check icon in the primary green. The active step is highlighted. Inactive steps are gray.

---

## 12. Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | Neon pooled PostgreSQL connection string |
| `DATABASE_URL_UNPOOLED` | Yes | Neon direct connection (for DDL statements) |
| `BETTER_AUTH_SECRET` | Yes | Secret for session signing (`openssl rand -base64 32`) |
| `BETTER_AUTH_URL` | No | Override base URL; auto-detected from Vercel env if not set |
| `VERCEL_URL` | Auto | Set by Vercel on preview deployments |
| `VERCEL_PROJECT_PRODUCTION_URL` | Auto | Set by Vercel on production |

The **Vercel AI Gateway** is used zero-config for all LLM calls — no `OPENAI_API_KEY` is required.

---

## 13. Local Development

```bash
# 1. Install dependencies
pnpm install

# 2. Configure environment
cp .env.example .env.local
# Set DATABASE_URL, DATABASE_URL_UNPOOLED, BETTER_AUTH_SECRET

# 3. Start the dev server
pnpm dev

# 4. Open http://localhost:3000
```

The first account created with the email matching `ADMIN_EMAIL` in `lib/constants.ts` automatically receives `role: "admin"`.

**Database migrations** are applied manually as raw SQL (no Drizzle migration folder). Use the Neon console or the Neon MCP tool to run `ALTER TABLE` statements matching any schema changes in `lib/db/schema.ts`.

---

## 14. Key Design Decisions

**Deterministic scoring, not LLM categorization**
The LLM handles linguistic analysis only (verb extraction and classification). Category scoring uses fixed mathematical formulas in `lib/types.ts`. This makes results explainable, reproducible, and auditable — the same set of verbs always produces the same category score regardless of LLM variation across calls.

**Semantic analysis is backend-only and optional**
Deep semantic analysis (explicit vs. implicit verbs, per-category confidence, ambiguity) is expensive and would confuse users. It runs in a second parallel LLM call, is stored silently in the DB, and is surfaced only to admins in the Revisar tab where human judgment can act on it. A failure in this call never affects the user's experience.

**`Promise.allSettled` for parallel LLM calls**
The semantic schema is large and more likely to hit token limits or fail schema validation. `allSettled` guarantees the verb extraction result is always returned to the user even if the semantic call fails. The verb call is treated as the critical path; the semantic call degrades gracefully.

**Singleton `llmConfig` row**
No versioning or history of prompt changes. The admin edits the live config and it takes effect on the next evaluation. A full audit trail would add complexity not warranted at the current scale — the canonical documentation field partially covers the need for stable reference material.

**Better Auth with SIWE on Celo**
Better Auth provides native Drizzle integration and built-in SIWE support with full ownership of the auth flow. Celo is chosen over Ethereum mainnet because GPBRV (GreenPill Brazil) operates on Celo for its low fees and accessibility. Wallet sign-in is optional — users do not need a wallet to evaluate services.

**Admin protected by a single constant**
`ADMIN_EMAIL` in `lib/constants.ts` is referenced by both `lib/auth.ts` (role assignment on signup) and `app/actions/admin.ts` (protection against self-demotion or deletion of the primary admin). Changing the admin email requires updating this constant and redeploying — intentionally simple and explicit.
