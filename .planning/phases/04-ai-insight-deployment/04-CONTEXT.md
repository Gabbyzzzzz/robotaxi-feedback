# Phase 4: AI Insight & Deployment — Context

**Gathered:** 2026-04-17
**Status:** Ready for planning

<domain>
## Phase Boundary

Batch AI classification pipeline (classify all un-enriched Feedback rows via Claude), the `/insight` page (Top Issues ranked by Impact Score + on-demand AI analysis + snapshot history), and Vercel deployment with Neon DB connection.

</domain>

<decisions>
## Implementation Decisions

### Insight Page Layout
- **D-01:** Single scrolling page — no panels, no multi-step flow.
- **D-02:** Page order: Top Issues list (with Impact Score) → "Generate Analysis" button → analysis output renders inline below the button → snapshot selector dropdown near the top of the page.
- **D-03:** Snapshot selector defaults to "Latest analysis"; selecting a past snapshot repopulates the entire page with that snapshot's data.

### AI Output Structure (Hybrid)
- **D-04:** Overall summary at top — 2-3 sentences covering the big picture ("biggest shift is X, sentiment trending Y").
- **D-05:** Per-issue sections below the summary — each shows: issue name, impact score badge, severity tag, AI summary paragraph, and 2-3 typical passenger quotes.
- **D-06:** Product recommendations grouped at the bottom as actionable items, each tagged with which issue it addresses (e.g., "路线规划 — 增加人工接管提示").
- **D-07:** Summary + per-issue sections + recommendations all generated in a single Claude call (per CLAUDE.md constraint).

### Snapshot History UX
- **D-08:** Dropdown selector (`<Select>`) near the top of the page — not a drawer or separate section.
- **D-09:** Each dropdown item shows: `"YYYY-MM-DD HH:MM · N issues"` (e.g., "2026-04-17 14:32 · 5 issues").
- **D-10:** Model version NOT shown in the dropdown — visible only in the detail view when a snapshot is loaded (for debugging, not PM daily use).
- **D-11:** "Latest analysis" is the first/default option in the dropdown.

### Batch Classification Trigger
- **D-12:** Two entry points, one shared function in `src/lib/ai.ts`:
  - CLI script: `npm run classify` (local dev use)
  - API endpoint: `POST /api/admin/classify` (post-Vercel-deploy use — no terminal access needed)
- **D-13:** Script processes only Feedback rows missing an AIEnrichment record; returns count of processed rows.
- **D-14:** Overwrite synthetic seed enrichment (`modelVersion='seed-deterministic-v1'`) with real AI classifications via the same pipeline.

### Vercel Deployment
- **D-15:** Standard Next.js Vercel deploy; Neon DB via `DATABASE_URL` env var (already in `.env.example`).
- **D-16:** `ANTHROPIC_API_KEY` set in Vercel environment variables dashboard.

### Claude's Discretion
- Prompt engineering for classification and insight generation
- API route structure (follow existing patterns in `/api/dashboard/` and `/api/feedback/`)
- Loading/error states and skeleton UI
- Responsive layout details within the single-page structure

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Business Logic
- `docs/BUSINESS-UNDERSTANDING.md` — Section on AI Insight design intent
- `docs/DATA-SCHEMA.md` — InsightSnapshot schema (§2.3), AIEnrichment fields (§2.2)

### Existing Patterns
- `src/lib/ai.ts` — AI client + MODEL constant; Phase 4 adds `classify()` and `generateInsight()` here
- `src/lib/impact-score.ts` — `computeImpactScore()` reused in Insight page
- `src/lib/constants.ts` — English→Chinese label maps for all displayed enums
- `src/app/api/dashboard/top-issues/route.ts` — Top Issues query logic to reuse or adapt
- `src/app/feedback/` — Phase 2 page patterns (layout, nav, filter bar style)
- `prisma/schema.prisma` — InsightSnapshot model (authoritative for query construction)
- `.planning/REQUIREMENTS.md` — AIEN-01, AIEN-02, INSG-01 through INSG-04, DEPL-01

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/lib/impact-score.ts` + `computeImpactScore()` — already implements the Impact Score formula; Insight page should import directly
- `src/app/api/dashboard/top-issues/route.ts` — Top Issues query (groupBy category, freq × weight × neg ratio) can be adapted or called directly by the Insight API
- `src/components/site-nav.tsx` — already has `/insight` link; no nav changes needed
- `src/lib/ai.ts` — `anthropic` client and `MODEL` constant already exported; Phase 4 adds `classify()` and `generateInsight()` functions

### Established Patterns
- API routes follow Next.js App Router pattern with `NextResponse.json()` and try/catch error handling
- Prisma queries use `prisma.{model}.findMany()` / `groupBy()` — no raw SQL (avoids Neon pooler constraints)
- Chinese labels always via `getLabel()` from `constants.ts` — never hardcoded in components
- shadcn/ui Select for dropdowns, Card for content sections, Badge for tags — all installed in Phase 1

### Integration Points
- `/insight` route: create `src/app/insight/page.tsx` (nav already links to it)
- `POST /api/admin/classify`: new route under `src/app/api/admin/classify/`
- `POST /api/insight/generate`: triggers Claude call + writes InsightSnapshot
- `GET /api/insight/snapshots`: returns snapshot list for dropdown
- `GET /api/insight/snapshots/[id]`: returns specific snapshot data

</code_context>

<specifics>
## Specific Ideas

- Dropdown item format: `"2026-04-17 14:32 · 5 issues"` — date + time + issue count
- Model version visible in loaded snapshot detail view only (not in dropdown)
- `npm run classify` CLI + `POST /api/admin/classify` both call same function in `src/lib/ai.ts`
- PM use case for snapshot history: "last week vs this week" quick comparison via dropdown swap
- Interview demo scenario: hit `POST /api/admin/classify` endpoint to demo classification without terminal

</specifics>

<deferred>
## Deferred Ideas

- Dashboard ↔ Insight filter sync — explicitly out of scope per CLAUDE.md
- Real-time classification on feedback submission — out of scope (batch only per cost constraints)
- Multi-period comparison view (this week vs last week delta) — v2 requirement (ANLX-02)
- Export to CSV — v2 requirement (ANLX-03)

</deferred>

---

*Phase: 04-ai-insight-deployment*
*Context gathered: 2026-04-17*
