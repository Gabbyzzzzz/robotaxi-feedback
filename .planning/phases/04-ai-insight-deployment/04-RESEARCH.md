# Phase 4: AI Insight & Deployment — Research

**Researched:** 2026-04-17
**Domain:** Batch LLM classification + on-demand LLM analysis + Next.js/Vercel deployment
**Confidence:** HIGH

## Summary

Phase 4 closes the product loop. Three tightly-related workstreams:

1. **Batch AI classification** — Fill `AIEnrichment` rows for any `Feedback` without one (and overwrite rows where `modelVersion='seed-deterministic-v1'`). Shared function in `src/lib/ai.ts`; two entry points (CLI `npm run classify` and `POST /api/admin/classify`).
2. **`/insight` page** — Server-rendered shell + client component that shows Top Issues (ranked by existing Impact Score), a "Generate Analysis" button calling `POST /api/insight/generate` (single Claude call → summary + per-issue sections + recommendations → persists `InsightSnapshot`), and a snapshot history dropdown calling `GET /api/insight/snapshots` + `GET /api/insight/snapshots/[id]`.
3. **Vercel deployment** — Standard Next.js adapter; set `DATABASE_URL` (Neon pooled) and `ANTHROPIC_API_KEY`; bump `maxDuration` on the three AI-calling routes; verify all three pages load in prod.

The good news: almost every primitive is already in place. `src/lib/ai.ts` exports `anthropic` + `MODEL`. `src/lib/impact-score.ts` + `src/app/api/dashboard/dashboard-query.ts` already implement the Top-Issues ranking consumed by DASH-04 — Phase 4 reuses both directly. `@prisma/adapter-pg` is already wired for Neon via `DATABASE_URL`. `InsightSnapshot` model exists in `schema.prisma` unchanged. Nav already links to `/insight`. shadcn `<Select>`, `<Card>`, `<Badge>`, `<Skeleton>` are all installed.

The real risks are (a) Claude call latency on Vercel's default 15-second hobby limit (must set `maxDuration`), (b) single-call prompt design (one call must produce **summary + N per-issue sections + recommendations** in structured JSON), and (c) batch-classification idempotency — we must not re-classify rows with an existing non-seed `modelVersion`.

**Primary recommendation:** Use Anthropic's "forced tool use" pattern (tool_choice: `{type:"tool", name:"..."}`) to guarantee structured JSON for both `classify()` (per-feedback enrichment fields) and `generateInsight()` (summary + per-issue + recommendations). This avoids ad-hoc JSON parsing, gives us typed outputs, and is already standard practice in the existing `generate-feedback-texts.ts` pipeline (which uses a looser prompt-JSON approach — Phase 4 can upgrade to forced tool use).

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Insight Page Layout**
- **D-01:** Single scrolling page — no panels, no multi-step flow.
- **D-02:** Page order: Top Issues list (with Impact Score) → "Generate Analysis" button → analysis output renders inline below the button → snapshot selector dropdown near the top of the page.
- **D-03:** Snapshot selector defaults to "Latest analysis"; selecting a past snapshot repopulates the entire page with that snapshot's data.

**AI Output Structure (Hybrid)**
- **D-04:** Overall summary at top — 2-3 sentences covering the big picture ("biggest shift is X, sentiment trending Y").
- **D-05:** Per-issue sections below the summary — each shows: issue name, impact score badge, severity tag, AI summary paragraph, and 2-3 typical passenger quotes.
- **D-06:** Product recommendations grouped at the bottom as actionable items, each tagged with which issue it addresses (e.g., "路线规划 — 增加人工接管提示").
- **D-07:** Summary + per-issue sections + recommendations all generated in a single Claude call (per CLAUDE.md constraint).

**Snapshot History UX**
- **D-08:** Dropdown selector (`<Select>`) near the top of the page — not a drawer or separate section.
- **D-09:** Each dropdown item shows: `"YYYY-MM-DD HH:MM · N issues"` (e.g., "2026-04-17 14:32 · 5 issues").
- **D-10:** Model version NOT shown in the dropdown — visible only in the detail view when a snapshot is loaded (for debugging, not PM daily use).
- **D-11:** "Latest analysis" is the first/default option in the dropdown.

**Batch Classification Trigger**
- **D-12:** Two entry points, one shared function in `src/lib/ai.ts`:
  - CLI script: `npm run classify` (local dev use)
  - API endpoint: `POST /api/admin/classify` (post-Vercel-deploy use — no terminal access needed)
- **D-13:** Script processes only Feedback rows missing an AIEnrichment record; returns count of processed rows.
- **D-14:** Overwrite synthetic seed enrichment (`modelVersion='seed-deterministic-v1'`) with real AI classifications via the same pipeline.

**Vercel Deployment**
- **D-15:** Standard Next.js Vercel deploy; Neon DB via `DATABASE_URL` env var (already in `.env.example`).
- **D-16:** `ANTHROPIC_API_KEY` set in Vercel environment variables dashboard.

### Claude's Discretion
- Prompt engineering for classification and insight generation
- API route structure (follow existing patterns in `/api/dashboard/` and `/api/feedback/`)
- Loading/error states and skeleton UI
- Responsive layout details within the single-page structure

### Deferred Ideas (OUT OF SCOPE)
- Dashboard ↔ Insight filter sync — explicitly out of scope per CLAUDE.md
- Real-time classification on feedback submission — out of scope (batch only per cost constraints)
- Multi-period comparison view (this week vs last week delta) — v2 requirement (ANLX-02)
- Export to CSV — v2 requirement (ANLX-03)
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| AIEN-01 | Batch classification script processes all feedback without AIEnrichment records and writes issue_type/sentiment/severity/vehicle_area to AIEnrichment | `Standard Stack` §classify(), `Architecture Patterns` §Batch classification pipeline, `Code Examples` §classify() |
| AIEN-02 | Classification uses Claude API (claude-sonnet-4-6) with structured output; all AI calls encapsulated in `src/lib/ai.ts` | `Architecture Patterns` §Forced tool-use for structured output, `Code Examples` §tool-based classify() |
| INSG-01 | `/insight` shows Top Issues ranked by Impact Score (issue type, count, impact score, severity badge) | `Architecture Patterns` §Reuse dashboard-query.rankTopIssues, `Don't Hand-Roll` §Top-Issues ranking |
| INSG-02 | On-demand analysis generates per-issue summary with passenger quotes + product recommendations in a single Claude call | `Code Examples` §generateInsight() single-call tool schema, `Common Pitfalls` §Single-call latency |
| INSG-03 | Each generation saved as InsightSnapshot (timestamp + top issues + impact scores + summary + suggestions) | `Architecture Patterns` §Snapshot write schema, `Code Examples` §InsightSnapshot persistence |
| INSG-04 | User can view history of past snapshots and load a previous one | `Architecture Patterns` §Snapshot list/detail endpoints, `Code Examples` §dropdown load pattern |
| DEPL-01 | App deploys to Vercel with Neon DB via env vars; all pages load without errors in production | `Architecture Patterns` §Vercel deployment, `Common Pitfalls` §maxDuration, `Environment Availability` |

**Note on "vehicle_area" in AIEN-01 / success criterion 1:** The current Prisma schema does not have a `vehicle_area` column — `AIEnrichment` stores `category`, `sentiment`, `severity`, `issueTags` (String[]), `confidence`, `modelVersion`. REQUIREMENTS.md uses "issue_type" for what the schema calls `category`, and "vehicle_area" is not in the schema. Interpretation: `issue_type` → `category`; `vehicle_area` → a specific tag within `issueTags` (free-form string array is where vehicle-area hints live). Planner must confirm this mapping and either:
  (a) treat `issueTags` as the field that carries vehicle-area/part-level hints (recommended — no schema change), or
  (b) add a `vehicleArea` column via a new migration (schema change — slower, more risk).

Recommendation: **option (a).** Prompt `classify()` to return `issueTags` as a short array of Chinese tags; include vehicle-area tags when relevant (e.g., "空调", "屏幕", "刹车"). This matches the existing schema and how Phase 1 seed populated `issueTags`.
</phase_requirements>

## Project Constraints (from CLAUDE.md)

- **Language split:** English for DB/API/Prisma/variable names; Chinese for comments and UI labels (via `getLabel()` from `src/lib/constants.ts`). Never hardcode Chinese in components.
- **AI encapsulation:** All AI calls live in `src/lib/ai.ts`. No scattered `anthropic.messages.create` in components or routes.
- **API key handling:** Read from `process.env.ANTHROPIC_API_KEY`. Never commit; never log the key value.
- **Batch-only classification:** Never call classification inline per request; offline batch via CLI/admin endpoint only (cost + latency).
- **No auth:** Admin classification endpoint is intentionally unauthenticated (internal tool). Still safe because the only side-effect is enrichment overwrites.
- **Prisma queries only:** No raw `$queryRaw` (STATE decision from Phase 1 — Neon pooler SQL-mode constraint). Use `prisma.model.*` for everything.
- **Testing:** Vitest (`npm run test`) is the established runner. Pure functions should have unit tests; keep the pattern for new helpers.
- **Env files:** `.env.example` is the canonical list of required envs; `.env.local` is gitignored. Vercel env is set via dashboard.
- **Model constant:** `MODEL = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-6"` — use this constant, don't hardcode.
- **No Dashboard ↔ List filter sync** — explicitly out of scope for v1.

## Standard Stack

### Core (already installed — verified in package.json)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@anthropic-ai/sdk` | ^0.90.0 | Claude API client | Official SDK, already in use for seed text generation |
| `next` | 16.2.4 | App Router route handlers + SSR shell | Already the framework |
| `@prisma/client` + `@prisma/adapter-pg` | ^7.7.0 | DB access through Neon via pg pool | Established Phase 1 pattern |
| `pg` | ^8.20.0 | Underlying TCP driver | Works in Vercel Node runtime (not Edge) |
| `sonner` | ^2.0.7 | Toast notifications for admin actions ("classified N rows") | Already installed; shadcn-blessed toaster |
| `react` | 19.2.4 | UI | — |
| `recharts` | ^3.8.1 | Not needed in Phase 4 (no charts on /insight) | Present but unused here |
| `zod` | ^4.3.6 | Optional: parse/validate tool-use JSON from Claude | Already installed; cheap extra safety |

**No new dependencies should be added in Phase 4.** Every capability is already available.

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Anthropic SDK forced tool_use | AI SDK (`ai` package) + `generateObject` | Added dep, new abstraction layer, but nicer Zod-native API. Rejected — scope creep. |
| `@neondatabase/serverless` HTTP driver | stay on `@prisma/adapter-pg` | Serverless HTTP driver is edge-friendly but Prisma 7's adapter-pg on Neon pooled URL works in Vercel Node runtime (already proven Phase 1). No change. |
| Inline `fetch` to Anthropic REST | SDK | SDK handles retries, types, block parsing — no reason to regress. |
| Forced tool-use | new Anthropic Structured Outputs (public beta) | Beta, more surface area; tool-use is GA and sufficient for our single-shape response. Defer structured-outputs until out of beta. |

### Version verification

- `@anthropic-ai/sdk@^0.90.0` — already on a recent 2026 line; `messages.create` with tool_use is stable, `claude-sonnet-4-6` is supported.
- `next@16.2.4` — App Router, route handlers, `export const maxDuration` is stable.
- `@prisma/client@^7.7.0` / `@prisma/adapter-pg@^7.7.0` — already running on Neon pooled URL via Phase 1; no upgrade needed.

## Architecture Patterns

### Recommended Project Structure (deltas vs today)

```
src/
├── lib/
│   ├── ai.ts              # ADD: classify(feedback[]), generateInsight(topIssues, feedback[])
│   └── constants.ts       # no change
├── app/
│   ├── insight/
│   │   ├── page.tsx               # ADD: server shell + <InsightClient />
│   │   ├── insight-client.tsx     # ADD: top-level client component
│   │   ├── top-issues-list.tsx    # ADD: Top Issues ranked view
│   │   ├── analysis-view.tsx      # ADD: summary + per-issue sections + recs
│   │   ├── snapshot-select.tsx    # ADD: dropdown with "Latest" + history
│   │   └── use-insight-data.ts    # ADD: fetch hooks
│   └── api/
│       ├── admin/
│       │   └── classify/route.ts            # ADD: POST → calls classify()
│       └── insight/
│           ├── top-issues/route.ts          # ADD or reuse dashboard/top-issues
│           ├── generate/route.ts            # ADD: POST → calls generateInsight(), writes snapshot
│           └── snapshots/
│               ├── route.ts                  # ADD: GET list
│               └── [id]/route.ts             # ADD: GET by id
└── scripts/
    └── classify.ts       # ADD: tsx entry for `npm run classify`
```

Notes:
- Reuse `src/app/api/dashboard/top-issues/route.ts` output shape if possible. If `/insight` needs a richer payload (more than 5 issues, more metadata), add a second route `/api/insight/top-issues` that returns `limit: 10` (or whatever the page needs). Both call `rankTopIssues()` from `dashboard-query.ts`. Don't duplicate the ranking math.
- `src/app/insight/page.tsx` mirrors `src/app/page.tsx` (server component shell + client component) — keeps SSR cheap and interaction state local.

### Pattern 1: Batch classification pipeline

**What:** A pure-ish function in `src/lib/ai.ts` takes `Feedback[]` (rows without enrichment, or with `modelVersion='seed-deterministic-v1'`), splits into batches of ~20-25, calls Claude with forced tool-use to produce structured `{ feedbackId, category, sentiment, severity, issueTags, confidence }[]`, and persists via `prisma.aIEnrichment.upsert()`.

**When to use:** Both CLI (`npm run classify`) and API route (`POST /api/admin/classify`) call the same exported function. Do NOT duplicate the logic in two places.

**Example (schema skeleton):**
```typescript
// src/lib/ai.ts — new additions (Phase 4)
import { z } from "zod";
import { anthropic, MODEL } from "./ai";
import { prisma } from "./db";

const MODEL_VERSION = "claude-sonnet-4-6-v1"; // distinct from seed-deterministic-v1

const ClassifyResultSchema = z.object({
  results: z.array(z.object({
    feedbackId: z.string(),
    category: z.enum([
      "pickup_experience","driving_comfort","route_planning",
      "system_issue","cabin_environment","trust_safety",
      "positive_general","other",
    ]),
    sentiment: z.enum(["positive","neutral","negative"]),
    severity: z.enum(["low","medium","high","critical"]),
    issueTags: z.array(z.string()).max(5),
    confidence: z.number().min(0).max(1),
  })),
});

export async function classifyBatch(
  feedback: Array<{ id: string; rating: number; feedbackText: string; city: string; channel: string }>
): Promise<z.infer<typeof ClassifyResultSchema>["results"]> {
  const tool = {
    name: "record_classifications",
    description: "Record structured AI classification for each feedback row.",
    input_schema: { /* JSON Schema mirroring ClassifyResultSchema */ },
  };
  const msg = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 4000,
    tools: [tool],
    tool_choice: { type: "tool", name: "record_classifications" },
    system: CLASSIFY_SYSTEM_PROMPT, // see Code Examples
    messages: [{ role: "user", content: renderClassifyUserPrompt(feedback) }],
  });
  const block = msg.content.find((b) => b.type === "tool_use");
  if (!block || block.type !== "tool_use") throw new Error("No tool_use block in response");
  const parsed = ClassifyResultSchema.parse(block.input);
  return parsed.results;
}

export async function classifyMissing(opts: { overwriteSeed?: boolean } = {}) {
  // Find Feedback rows missing enrichment OR with seed marker
  const targets = await prisma.feedback.findMany({
    where: opts.overwriteSeed
      ? { OR: [
          { enrichment: null },
          { enrichment: { modelVersion: "seed-deterministic-v1" } },
        ]}
      : { enrichment: null },
    select: { id: true, rating: true, feedbackText: true, city: true, feedbackSource: true },
  });
  // Batch, call classifyBatch, upsert into AIEnrichment with modelVersion = MODEL_VERSION
  // Return { processed: targets.length }
}
```

### Pattern 2: Single-call insight generation with forced tool-use

**What:** One Claude call accepts Top Issues (computed from DB) + a sample of passenger quotes per issue, returns a structured object: `{ overallSummary, perIssue: [{category, summary, quotes[]}], recommendations: [{text, addressesCategory}] }`.

**Why single call (D-07):** Cost, latency, and consistency (one "voice" across summary/per-issue/recommendations).

**Example:**
```typescript
// src/lib/ai.ts
const GenerateInsightSchema = z.object({
  overallSummary: z.string(),                           // D-04: 2-3 句
  perIssue: z.array(z.object({                          // D-05
    category: z.string(),
    summary: z.string(),
    quotes: z.array(z.string()).min(2).max(3),          // 2-3 原声
  })),
  recommendations: z.array(z.object({                   // D-06
    addressesCategory: z.string(),
    text: z.string(),
  })),
});

export async function generateInsight(input: {
  topIssues: TopIssueItem[];                            // reused from /dashboard/top-issues
  quotesByCategory: Record<Category, string[]>;         // sampled passenger feedbackText
}): Promise<z.infer<typeof GenerateInsightSchema>> {
  // same forced tool-use pattern; pass quotes inline so Claude can ground summaries
}
```

### Pattern 3: Snapshot write schema

`InsightSnapshot` columns:
- `filterParams` (Json) — store `{ range: "all", limit: 5, generatedFrom: "on_demand" }` as forward-compatible metadata
- `topIssues` (Json) — store the `TopIssueItem[]` exactly as ranked at generation time
- `summary` (Text) — serialized overallSummary + perIssue sections (recommended: store as JSON string for easy re-render)
- `suggestions` (Text) — serialized recommendations (JSON string)
- `modelVersion` (String) — `MODEL` constant value at time of generation

**Alternative:** Since Prisma's `summary` and `suggestions` are plain `Text`, storing JSON strings keeps the column strict-typed at the Prisma level. We can parse on read. This avoids a schema migration.

### Pattern 4: Snapshot list/detail endpoints

```typescript
// GET /api/insight/snapshots → list for dropdown
// Return: Array<{ id, generatedAt, modelVersion, issueCount }>
const rows = await prisma.insightSnapshot.findMany({
  orderBy: { generatedAt: "desc" },
  take: 50,
  select: { id: true, generatedAt: true, modelVersion: true, topIssues: true },
});
return rows.map((r) => ({
  id: r.id,
  generatedAt: r.generatedAt,
  modelVersion: r.modelVersion,
  issueCount: Array.isArray(r.topIssues) ? r.topIssues.length : 0,
}));

// GET /api/insight/snapshots/[id] → full payload
```

### Pattern 5: Vercel deployment topology

| Concern | Solution |
|---------|----------|
| Runtime | Node (default) — needed for `pg` TCP driver. Do NOT set `export const runtime = "edge"`. |
| DB URL | `DATABASE_URL` = Neon pooled URL (host contains `-pooler`). Already in `.env.example`. |
| API key | `ANTHROPIC_API_KEY` — set in Vercel dashboard (Settings → Environment Variables, all envs). |
| Model | `ANTHROPIC_MODEL=claude-sonnet-4-6` (optional; defaults to that value in `src/lib/ai.ts`). |
| maxDuration | `export const maxDuration = 60` at top of `/api/admin/classify/route.ts` and `/api/insight/generate/route.ts`. Pro plan allows up to 60s (Hobby defaults to 15s). |
| Build | `npm run build` must succeed even without `ANTHROPIC_API_KEY`. `src/lib/ai.ts` already warns instead of throwing — keep that shape. |
| Migration | Already applied to Neon during Phase 1 (`prisma/migrations/20260417032802_init`). Vercel build does NOT run migrations automatically. Add `"postinstall": "prisma generate"` to package.json if client generation is needed at build time (verify current build — it likely already works because `@prisma/client` was generated locally). |

### Anti-Patterns to Avoid

- **Calling Claude from a client component.** Always server-only (route handler or CLI). `ANTHROPIC_API_KEY` must never be bundled to the browser.
- **Two implementations of classify (one in CLI, one in route).** Single function in `src/lib/ai.ts`; both entry points import it.
- **Storing the raw Claude SDK message object in DB.** Store only the parsed, validated shape.
- **Re-ranking Top Issues in the frontend.** Always call the API; the existing server ranking is the source of truth.
- **Blocking the UI with a `fetch(...).then(...)` on a 30-40s call with no loading state.** Use a disabled button + `<Skeleton>` + sonner toast on completion.
- **Committing classification state in the `Feedback` table.** Keep it in `AIEnrichment` (immutable raw data rule from Phase 1 STATE).
- **Skipping `modelVersion` bump.** Always set `modelVersion = MODEL` (or a distinct constant like `"claude-sonnet-4-6-v1"`) on real AI classifications so seed rows can be distinguished from production rows.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Top-Issues ranking | New `groupBy` + score function | `rankTopIssues()` from `src/app/api/dashboard/dashboard-query.ts` | Already tested (`dashboard-query.test.ts`) and used by DASH-04 |
| Impact Score math | Re-derive weights inline | `computeImpactScore()` / `categoryWeight()` / `categoryToGroup()` from `src/lib/impact-score.ts` | Formula is locked; single source of truth |
| Enum → Chinese label | Hardcode labels in JSX | `getLabel(CATEGORY_LABELS, cat)` etc. from `src/lib/constants.ts` | CLAUDE.md rule; survives DB enum additions |
| JSON parsing from Claude text output | `JSON.parse(msg.content[0].text)` with regex cleanup | Forced `tool_use` + Zod validation of `block.input` | SDK guarantees structured JSON when tool_choice forces a specific tool |
| Retry/backoff for Anthropic rate limits | Custom `try/catch` loop | SDK built-in retries (up to 2 by default) | Already handled by `@anthropic-ai/sdk@0.90` |
| Connection pool management | New `Pool` instance per route | Reuse `prisma` singleton from `src/lib/db.ts` | Already configured via `PrismaPg` + Neon pooled URL |
| Postgres driver at the edge | Neon serverless HTTP driver switch | Stay on Node runtime + `@prisma/adapter-pg` | Edge is an optimization we don't need; Phase 1 decision locked pg pool |
| Streaming Claude responses to the UI | SSE / server-sent events | Single await, toast on complete | Single-call insight is ~30s; UX is "loading → done" — streaming adds complexity for no PM value |

**Key insight:** Phase 4 is 80% wiring existing parts together. The two genuinely new things are the two AI functions (`classifyBatch`, `generateInsight`) and the snapshot persistence. Everything else exists.

## Runtime State Inventory

Not applicable — Phase 4 is greenfield additions (new tables rows, new routes, new pages). No renames, no refactors, no migrations. **None found in any category.**

- Stored data: None — Phase 4 adds rows to existing `AIEnrichment` and `InsightSnapshot` tables; no data rename or migration.
- Live service config: None — no external service config to rewrite.
- OS-registered state: None — no scheduled tasks, launchd, systemd, or pm2 registrations.
- Secrets/env vars: Adding `ANTHROPIC_API_KEY` to Vercel env is a **new** secret, not a rename. Already documented in `.env.example`.
- Build artifacts: None — no package renames or egg-info-style artifacts in a Next.js/Prisma project.

## Common Pitfalls

### Pitfall 1: Vercel 15-second default timeout kills the AI call
**What goes wrong:** `POST /api/insight/generate` takes 20-40s for a single-shot Claude call with 5-7 issues + quotes. Hobby plan times out at 10s; Pro defaults to 15s unless overridden.
**Why it happens:** Default `maxDuration` is tiny. `claude-sonnet-4-6` with structured output routinely takes 20-30s for medium prompts.
**How to avoid:** Add `export const maxDuration = 60;` at the top of both AI-calling route files. On Pro plan this is the ceiling.
**Warning signs:** Function returns 504 in production but works locally.

### Pitfall 2: ANTHROPIC_API_KEY missing at build time breaks deploy
**What goes wrong:** `src/lib/ai.ts` tries to create the Anthropic client at module-load; if `process.env.ANTHROPIC_API_KEY` is absent during `next build`, imports fail.
**Why it happens:** Next.js evaluates module top-level code during build.
**How to avoid:** The current `src/lib/ai.ts` already handles this — it `console.warn`s but still returns a client with `apiKey: ""`. Keep that shape. **Do not** add `throw new Error(...)` at module load.
**Warning signs:** Build logs show "ANTHROPIC_API_KEY is not set" warning; runtime calls fail with 401.

### Pitfall 3: Seed `modelVersion` not overwritten
**What goes wrong:** Phase 1 seeded all 150 rows with `modelVersion='seed-deterministic-v1'`. If `classifyMissing()` only looks at `enrichment: null`, the seed rows never get real classifications and the Insight page runs on synthetic tags forever.
**Why it happens:** A naive filter `where: { enrichment: null }` excludes seeded rows because they DO have an enrichment — just a fake one.
**How to avoid (D-14):** Filter by `enrichment: null OR enrichment.modelVersion='seed-deterministic-v1'`. Upsert (not create) into `AIEnrichment` so existing rows are overwritten.
**Warning signs:** After `npm run classify`, `SELECT DISTINCT model_version FROM ai_enrichment` still shows both markers.

### Pitfall 4: `max_tokens` too low for single-shot insight
**What goes wrong:** Claude truncates the tool-use JSON mid-object → Zod parse fails → 500 error in production.
**Why it happens:** `generateInsight()` emits `overallSummary + 5 × {summary + 3 quotes} + N recommendations` — easily 1500-2500 tokens in Chinese.
**How to avoid:** Set `max_tokens: 4000` minimum on `generateInsight()`. On `classifyBatch()` with 25 rows × ~80 tokens each, 4000 is comfortable.
**Warning signs:** Occasional 500s under load; Claude response `stop_reason: "max_tokens"`.

### Pitfall 5: Tool-use response ordering
**What goes wrong:** `msg.content` is an array with mixed `text` and `tool_use` blocks. Taking `msg.content[0]` blindly returns a text block (Claude sometimes emits a short text preamble before the tool call).
**Why it happens:** Anthropic API behavior; not an error.
**How to avoid:** Always `find((b) => b.type === "tool_use")`. Never index `[0]`.
**Warning signs:** `TypeError: block.input is undefined`.

### Pitfall 6: Neon cold-start connection timeout
**What goes wrong:** First request after a long idle kills the pg pool creation with a connection timeout.
**Why it happens:** Neon's compute suspends on idle; first query triggers cold start (~1-2s).
**How to avoid:** `@prisma/adapter-pg` + pooled URL already handles this. Ensure `DATABASE_URL` on Vercel uses the pooled URL (host contains `-pooler`). Phase 1 `.env.example` template already encodes this.
**Warning signs:** Sporadic `P1001: Can't reach database server` in production.

### Pitfall 7: Running `classify` against empty DB in prod
**What goes wrong:** `POST /api/admin/classify` on a freshly-deployed Vercel instance does nothing — because the Feedback table is empty (seed ran locally, data was written to local Neon branch, prod branch might be empty if team uses branches).
**Why it happens:** Neon branches are separate databases. The `DATABASE_URL` in Vercel might point to a different branch than the local `.env.local`.
**How to avoid:** Confirm `DATABASE_URL` on Vercel points to the same Neon branch where seed ran. If the demo uses a separate prod branch, run seed against prod branch before demo.
**Warning signs:** `/insight` shows "No Top Issues" after deploy; `classify` returns `{ processed: 0 }`.

### Pitfall 8: Claude returns an unknown Category value
**What goes wrong:** Prompt describes 8 categories; Claude hallucinates a 9th (e.g., "customer_service"). `prisma.aIEnrichment.upsert()` then fails with Postgres enum violation.
**Why it happens:** LLMs occasionally wander even with tool schemas.
**How to avoid:** Forced tool-use with an `enum` constraint in JSON Schema actively prevents this at the model level (structured constraint). Additionally, Zod `.enum()` catches it before DB write. On Zod parse failure, log + fall back to `category: "other"`.
**Warning signs:** 500 on classify with message `invalid input value for enum "Category"`.

### Pitfall 9: Prisma Client not regenerated on Vercel build
**What goes wrong:** New schema field or newly-generated client not present at runtime → `TypeError: prisma.insightSnapshot.findMany is not a function` (or similar).
**Why it happens:** Vercel may cache `node_modules`; Prisma Client is a generated artifact.
**How to avoid:** Add `"postinstall": "prisma generate"` to `package.json` if not already present. **Verify** by inspecting current package.json — our current script list lacks it. For Phase 4 we don't need new schema changes, but the postinstall is a hygiene fix worth including.
**Warning signs:** Local build OK, Vercel build succeeds, runtime crashes on first `prisma.*` call.

## Code Examples

Verified patterns from official sources and the existing codebase.

### 1. Forced tool-use for structured classification

```typescript
// Source: https://docs.anthropic.com/en/docs/build-with-claude/tool-use
//         + existing src/lib/ai.ts pattern
import { anthropic, MODEL } from "./ai";

const CLASSIFY_TOOL = {
  name: "record_classifications",
  description: "为每条乘客反馈输出结构化的 AI 标签。",
  input_schema: {
    type: "object",
    properties: {
      results: {
        type: "array",
        items: {
          type: "object",
          properties: {
            feedbackId: { type: "string" },
            category: { type: "string", enum: [
              "pickup_experience","driving_comfort","route_planning",
              "system_issue","cabin_environment","trust_safety",
              "positive_general","other",
            ]},
            sentiment: { type: "string", enum: ["positive","neutral","negative"] },
            severity: { type: "string", enum: ["low","medium","high","critical"] },
            issueTags: { type: "array", items: { type: "string" }, maxItems: 5 },
            confidence: { type: "number", minimum: 0, maximum: 1 },
          },
          required: ["feedbackId","category","sentiment","severity","issueTags","confidence"],
        },
      },
    },
    required: ["results"],
  },
} as const;

const msg = await anthropic.messages.create({
  model: MODEL,
  max_tokens: 4000,
  tools: [CLASSIFY_TOOL],
  tool_choice: { type: "tool", name: "record_classifications" },
  system: "你是 Robotaxi 反馈分析师。根据乘客反馈文本、评分、城市、渠道,为每条反馈输出 category/sentiment/severity/issueTags/confidence。严格按工具 schema 返回。",
  messages: [{ role: "user", content: userPromptWithBatch }],
});

const toolBlock = msg.content.find((b) => b.type === "tool_use");
if (!toolBlock || toolBlock.type !== "tool_use") throw new Error("No tool_use block");
const { results } = ClassifyResultSchema.parse(toolBlock.input);
```

### 2. CLI entry for classify

```typescript
// scripts/classify.ts
import { config } from "dotenv";
config({ path: ".env.local" });

import { classifyMissing } from "@/lib/ai";

async function main() {
  const { processed } = await classifyMissing({ overwriteSeed: true });
  console.log(`Classified ${processed} feedback rows.`);
}

main().catch((err) => { console.error(err); process.exit(1); });
```

Add to `package.json`:
```json
"scripts": {
  "classify": "tsx scripts/classify.ts"
}
```

### 3. Admin API entry

```typescript
// src/app/api/admin/classify/route.ts
import { NextResponse } from "next/server";
import { classifyMissing } from "@/lib/ai";

export const maxDuration = 60;         // Vercel Pro max
export const dynamic = "force-dynamic"; // never cache

export async function POST() {
  try {
    const { processed } = await classifyMissing({ overwriteSeed: true });
    return NextResponse.json({ processed });
  } catch (err) {
    console.error("[POST /api/admin/classify]", err);
    return NextResponse.json({ error: "分类失败，请查看服务器日志" }, { status: 500 });
  }
}
```

### 4. Single-call insight generation

```typescript
// src/lib/ai.ts — generateInsight
const GENERATE_INSIGHT_TOOL = {
  name: "deliver_insight",
  description: "输出 Top Issues 的整体摘要、逐项分析与产品建议。",
  input_schema: {
    type: "object",
    properties: {
      overallSummary: { type: "string", description: "2-3 句整体摘要" },
      perIssue: {
        type: "array",
        items: {
          type: "object",
          properties: {
            category: { type: "string" },
            summary:  { type: "string", description: "该问题的 2-4 句专项摘要" },
            quotes:   { type: "array", items: { type: "string" }, minItems: 2, maxItems: 3 },
          },
          required: ["category","summary","quotes"],
        },
      },
      recommendations: {
        type: "array",
        items: {
          type: "object",
          properties: {
            addressesCategory: { type: "string" },
            text: { type: "string", description: "一句可落地的产品动作" },
          },
          required: ["addressesCategory","text"],
        },
      },
    },
    required: ["overallSummary","perIssue","recommendations"],
  },
} as const;

// POST /api/insight/generate:
//   1. Call rankTopIssues() to get Top Issues
//   2. For each top issue's category, sample 5-8 feedbackText strings from DB (prefer negative rating)
//   3. Call generateInsight({ topIssues, quotesByCategory })
//   4. Persist InsightSnapshot with { filterParams, topIssues, summary: JSON.stringify({overallSummary, perIssue}), suggestions: JSON.stringify(recommendations), modelVersion: MODEL }
//   5. Return the snapshot row
```

### 5. Route handler for generate + snapshot write

```typescript
// src/app/api/insight/generate/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { MODEL } from "@/lib/ai";
import { generateInsight, sampleQuotesByCategory } from "@/lib/ai";
import { rankTopIssues } from "@/app/api/dashboard/dashboard-query";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function POST() {
  try {
    // 1. Top Issues
    const [freq, neg] = await Promise.all([
      prisma.aIEnrichment.groupBy({ by: ["category"], _count: { _all: true } }),
      prisma.aIEnrichment.groupBy({
        by: ["category"],
        _count: { _all: true },
        where: { feedback: { rating: { in: [1, 2] } } },
      }),
    ]);
    const negMap = new Map(neg.map((r) => [r.category, r._count._all]));
    const rows = freq.map((r) => ({
      category: r.category,
      frequency: r._count._all,
      negativeCount: negMap.get(r.category) ?? 0,
    }));
    const topIssues = rankTopIssues(rows, 5);

    // 2. Quotes per top category
    const quotes = await sampleQuotesByCategory(topIssues.map((i) => i.category));

    // 3. Claude call
    const insight = await generateInsight({ topIssues, quotesByCategory: quotes });

    // 4. Persist
    const snapshot = await prisma.insightSnapshot.create({
      data: {
        filterParams: { limit: 5, source: "on_demand" },
        topIssues: topIssues as unknown as object,
        summary: JSON.stringify({ overallSummary: insight.overallSummary, perIssue: insight.perIssue }),
        suggestions: JSON.stringify(insight.recommendations),
        modelVersion: MODEL,
      },
    });

    return NextResponse.json({ snapshotId: snapshot.id });
  } catch (err) {
    console.error("[POST /api/insight/generate]", err);
    return NextResponse.json({ error: "生成洞察失败" }, { status: 500 });
  }
}
```

### 6. Snapshot list (for dropdown)

```typescript
// src/app/api/insight/snapshots/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await prisma.insightSnapshot.findMany({
    orderBy: { generatedAt: "desc" },
    take: 50,
    select: { id: true, generatedAt: true, modelVersion: true, topIssues: true },
  });
  return NextResponse.json({
    items: rows.map((r) => ({
      id: r.id,
      generatedAt: r.generatedAt,
      modelVersion: r.modelVersion,
      issueCount: Array.isArray(r.topIssues) ? r.topIssues.length : 0,
    })),
  });
}
```

### 7. Dropdown label format (D-09)

```typescript
function formatSnapshotLabel(generatedAt: Date, issueCount: number): string {
  const y = generatedAt.getFullYear();
  const m = String(generatedAt.getMonth() + 1).padStart(2, "0");
  const d = String(generatedAt.getDate()).padStart(2, "0");
  const hh = String(generatedAt.getHours()).padStart(2, "0");
  const mm = String(generatedAt.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${d} ${hh}:${mm} · ${issueCount} issues`;
}
// e.g. "2026-04-17 14:32 · 5 issues"
```

### 8. Insight page shell (mirrors existing /page.tsx pattern)

```typescript
// src/app/insight/page.tsx
import { Suspense } from "react";
import { InsightClient } from "./insight-client";

export const metadata = { title: "AI 洞察 · Robotaxi Feedback Platform" };

export default function InsightPage() {
  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto max-w-screen-2xl px-6 py-5">
          <h1 className="text-2xl font-semibold tracking-tight">AI 洞察</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Top Issues、整体摘要、产品建议与历史快照
          </p>
        </div>
      </header>
      <Suspense fallback={null}>
        <InsightClient />
      </Suspense>
    </main>
  );
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Prompt-only JSON + regex cleanup (used in `prisma/generate-feedback-texts.ts`) | Forced `tool_use` with JSON Schema + Zod parse | Anthropic tool-use GA in 2024; Phase 4 should use this upgrade | Zero parse errors, typed output, simpler code |
| Direct Neon connection via raw `pg` | `@prisma/adapter-pg` + Neon pooled URL | Prisma 7 (2025) shifted adapters; Phase 1 already adopted | Works in both Node scripts and Next.js Node runtime |
| Edge runtime with serverless HTTP driver | Node runtime + pg pool | Vercel 2026 Fluid compute recommends Node+pg for most workloads | No reason to force edge; simpler, compatible with Prisma |
| Anthropic Structured Outputs (public beta, 2025) | Forced tool_use (GA) | Structured outputs GA rolling out but still beta for many; tool_use is stable | Tool-use is the safe choice until structured outputs is GA + proven |

**Deprecated/outdated to avoid:**
- `@neondatabase/serverless` HTTP driver with Prisma — only needed if you run on Cloudflare Workers or Vercel Edge runtime. We're on Node runtime. Skip.
- `npx prisma db seed` as the classification trigger — seed is idempotent setup, not batch AI. Use a dedicated `classify` script.

## Open Questions

1. **How should `vehicle_area` in REQUIREMENTS.md map to the schema?**
   - What we know: Success criterion 1 names four fields — issue_type, sentiment, severity, vehicle_area. Only three of those are Prisma columns. `issueTags` is a String[] that can carry vehicle-area hints.
   - What's unclear: Whether the plan should add a `vehicleArea` column (schema migration + rollout risk) or interpret it as a tag within `issueTags`.
   - Recommendation: **Interpret as `issueTags`** — no schema change, consistent with Phase 1 seed data (`issueTags` already encodes the "部位/标签" dimension). Flag this decision in the plan and mention in the deployed app's docs.

2. **Should the "Generate Analysis" button be rate-limited?**
   - What we know: No auth; Claude calls cost real money; single-user internal tool.
   - What's unclear: Whether to debounce the button client-side only, or to throttle server-side.
   - Recommendation: Client-side disable during in-flight request is sufficient for v1. Internal tool, 1-3 users.

3. **Does the prod Neon branch already have seed data?**
   - What we know: STATE.md notes that Phase 1 P05 wrote seed to the Neon branch referenced by local `.env.local`. Vercel `DATABASE_URL` may or may not point to the same branch.
   - What's unclear: Whether DEPL-01's "all pages load without errors" verification in prod will actually have data to display.
   - Recommendation: Planner should include a concrete verification task ("confirm prod Neon branch has ≥1 row in Feedback and AIEnrichment; re-seed if empty") and document the branch URL mapping.

4. **`package.json` has no `postinstall: prisma generate` — does Vercel build currently succeed?**
   - What we know: Phase 3 deployed locally via `npm run dev`; no prod deploy yet.
   - What's unclear: Whether Vercel's build cache preserves `.prisma/client` between builds or if we need an explicit generate hook.
   - Recommendation: Add `"postinstall": "prisma generate"` as a defensive measure before first deploy. Low cost, prevents a class of flaky "works locally, fails on Vercel" bugs.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node runtime | Next.js build + API routes | ✓ | package.json dep on `next@16.2.4`, Node 20+ expected on Vercel | — |
| `@anthropic-ai/sdk` | classify, generateInsight | ✓ | 0.90.0 in node_modules | — |
| `@prisma/client` + adapter-pg | All DB access | ✓ | 7.7.0 | — |
| `pg` (TCP driver) | Neon connection | ✓ | 8.20.0 | Switch to `@neondatabase/serverless` if edge runtime needed (not needed for v1) |
| `DATABASE_URL` (Neon pooled) | Prisma at runtime | ✓ locally; must be set on Vercel | — | No fallback — required for DEPL-01 |
| `ANTHROPIC_API_KEY` | classify, generateInsight | ✓ locally; must be set on Vercel | — | No fallback — required for AIEN-01 / INSG-02 |
| `ANTHROPIC_MODEL` (optional) | `MODEL` constant fallback | defaults to `claude-sonnet-4-6` if unset | — | Defaults handle absence |
| Vercel account / project | DEPL-01 deploy | Assumed ✓ (user resp.) | — | — |
| `npm`, `tsx`, `next` CLIs | Build + scripts | ✓ | — | — |

**Missing dependencies with no fallback:**
- Real `DATABASE_URL` in Vercel env pointing to a Neon branch that has data. Without it, `/insight` and `/` will show "no data" or 500.
- Real `ANTHROPIC_API_KEY` in Vercel env. Without it, classify + generate will 401 at runtime.

Both are operational tasks (set env vars in Vercel dashboard), not code blockers. The plan should include explicit tasks for setting them and a smoke-test step confirming both.

**Missing dependencies with fallback:**
- None.

## Validation Architecture

Skipped per `.planning/config.json` → `workflow.nyquist_validation: false`.

## Sources

### Primary (HIGH confidence)
- `./CLAUDE.md` — project constraints, code conventions, AI-call rules
- `.planning/phases/04-ai-insight-deployment/04-CONTEXT.md` — locked decisions D-01..D-16
- `.planning/REQUIREMENTS.md` — requirement IDs AIEN-01..DEPL-01
- `.planning/STATE.md` — accumulated decisions from Phases 1-3
- `docs/DATA-SCHEMA.md` — InsightSnapshot and AIEnrichment schema
- `docs/BUSINESS-UNDERSTANDING.md` — Impact Score rationale, insight design intent
- `prisma/schema.prisma` — authoritative DB shape
- `src/lib/ai.ts` — existing Anthropic client + MODEL constant
- `src/lib/impact-score.ts` + `src/lib/constants.ts` — reusable scoring/label helpers
- `src/app/api/dashboard/dashboard-query.ts` + `top-issues/route.ts` — the Top Issues ranking to reuse
- `src/components/site-nav.tsx` — `/insight` link already present
- `package.json` — verified dependency versions
- [Anthropic API: Tool Use](https://docs.anthropic.com/en/docs/build-with-claude/tool-use) — stable GA pattern for structured outputs via `tool_choice`
- [Anthropic API: Structured Outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) — public beta; noted for future migration
- [Vercel Functions: Configuring Maximum Duration](https://vercel.com/docs/functions/configuring-functions/duration) — `maxDuration` up to 60s on Pro
- [Next.js: Route Handlers](https://nextjs.org/docs/app/api-reference/file-conventions/route) — `export const maxDuration`, `dynamic`, `runtime` config
- [Neon Docs: Connect from Prisma](https://neon.com/docs/guides/prisma) — pooled URL usage
- [Prisma + Neon guide](https://www.prisma.io/docs/orm/overview/databases/neon) — adapter setup

### Secondary (MEDIUM confidence)
- [Thomas Wiegold — Claude Structured Output guide](https://thomas-wiegold.com/blog/claude-api-structured-output/) — tool-use vs structured-output comparison, verified against official docs
- [Inngest — How to solve Next.js timeouts](https://www.inngest.com/blog/how-to-solve-nextjs-timeouts) — corroborates Vercel maxDuration behavior

### Tertiary (LOW confidence)
- None relied on for load-bearing claims.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — every dep is already installed and verified in `package.json`.
- Architecture patterns: HIGH — reuses existing Phase 1-3 primitives; new code follows established route/page shapes.
- Pitfalls: HIGH — drawn from official Vercel + Anthropic docs and the existing codebase's known constraints (e.g., STATE.md's "no $queryRaw" decision).
- Open questions: MEDIUM — the `vehicle_area` ↔ schema mapping needs a planner/user decision; the prod Neon branch state needs operational confirmation.

**Research date:** 2026-04-17
**Valid until:** 2026-05-17 (30 days — stable ecosystem, no major breaking changes expected in Anthropic SDK 0.90.x, Next.js 16.2.x, or Prisma 7.7.x within that window)
