---
phase: 04-ai-insight-deployment
plan: "02"
subsystem: insight-page
tags: [ai, insight, snapshot, top-issues, claude-api]
dependency_graph:
  requires:
    - 04-01 (ai.ts base with anthropic/MODEL/MODEL_VERSION/classifyBatch/classifyMissing)
    - 03-02 (rankTopIssues in dashboard-query.ts, TopIssueItem type)
    - 01-01 (InsightSnapshot schema, prisma singleton)
  provides:
    - GET /api/insight/top-issues — Top Issues ranked by Impact Score
    - POST /api/insight/generate — single Claude call, writes InsightSnapshot
    - GET /api/insight/snapshots — list for dropdown
    - GET /api/insight/snapshots/[id] — full snapshot by id
    - /insight page — snapshot selector + Top Issues + analysis view
  affects:
    - src/lib/ai.ts (generateInsight, sampleQuotesByCategory appended)
    - src/types/insight.ts (new shared types file)
tech_stack:
  added: []
  patterns:
    - "single Claude call via tool_use (deliver_insight) for overallSummary + perIssue + recommendations"
    - "JSON.stringify for summary/suggestions stored as Text in InsightSnapshot; JSON.parse on read"
    - "client fetch hooks in use-insight-data.ts; all AI isolated to server /api routes"
    - "auto-load latest snapshot on mount via useEffect watching snapshots list"
key_files:
  created:
    - src/types/insight.ts
    - src/app/api/insight/top-issues/route.ts
    - src/app/api/insight/generate/route.ts
    - src/app/api/insight/snapshots/route.ts
    - src/app/api/insight/snapshots/[id]/route.ts
    - src/app/insight/page.tsx
    - src/app/insight/insight-client.tsx
    - src/app/insight/top-issues-list.tsx
    - src/app/insight/analysis-view.tsx
    - src/app/insight/snapshot-select.tsx
    - src/app/insight/use-insight-data.ts
  modified:
    - src/lib/ai.ts (appended generateInsight + sampleQuotesByCategory)
decisions:
  - "Store summary/suggestions as JSON-stringified Text (not separate Json columns) — matches existing InsightSnapshot schema where summary and suggestions are @db.Text; serialize on write, parse on read"
  - "sampleQuotesByCategory prioritizes rating<=2 (negative) first, falls back to rating=3 (neutral) if insufficient — ensures AI has real complaint signal"
  - "Auto-load newest snapshot on mount via setSelectedId(snapshots[0].id) — eliminates empty state on repeat visits"
  - "LATEST_VALUE sentinel ('__latest__') in SnapshotSelect maps to null in parent — avoids string/null confusion in Select value"
metrics:
  duration: "~5 minutes"
  completed_date: "2026-04-17"
  tasks_completed: 3
  files_changed: 12
---

# Phase 04 Plan 02: AI Insight Page — Summary

Single-call AI insight page delivering Top Issues ranked by Impact Score, AI-generated overall summary + per-issue analysis with passenger quotes, product recommendations, and snapshot history dropdown.

## What Was Built

### Types (src/types/insight.ts)
Shared types between API routes and client components. Free of runtime Prisma imports for client bundle safety. Exports: `PerIssueAnalysis`, `Recommendation`, `InsightGenerateResponse`, `SnapshotListItem`, `LoadedInsight`.

### AI Functions (src/lib/ai.ts additions)
- **`generateInsight()`** — Single Claude call using `deliver_insight` tool (D-07 compliance). Accepts `topIssues + quotesByCategory`, returns `overallSummary + perIssue[] + recommendations[]`. Zod-validated output with defensive quote array bounds (1..5 to handle Claude variance).
- **`sampleQuotesByCategory()`** — Per-category quote sampling: 6 quotes default, prioritizes rating<=2 (negative), fills to quota from rating=3 (neutral) if needed. Returns `Record<string, string[]>` indexed by Category enum value.

### API Routes

| Route | Method | Purpose |
|-------|--------|---------|
| `/api/insight/top-issues` | GET | Top Issues via shared `rankTopIssues()`, limit param (default 5, max 20) |
| `/api/insight/generate` | POST | Single Claude call, writes InsightSnapshot, maxDuration=60 |
| `/api/insight/snapshots` | GET | Last 50 snapshots for dropdown (generatedAt desc) |
| `/api/insight/snapshots/[id]` | GET | Full snapshot reconstruction (JSON.parse summary/suggestions) |

**Key constraint met:** No `anthropic.messages.create` calls in any route — all AI delegated to `src/lib/ai.ts`.

### /insight Page Components

- **page.tsx** — Server shell with Suspense, mirrors dashboard pattern
- **use-insight-data.ts** — Four client fetch hooks: `useTopIssues`, `useSnapshots`, `useLoadedSnapshot`, `useGenerate`
- **snapshot-select.tsx** — shadcn Select: `LATEST_VALUE` sentinel for null state (D-11), `YYYY-MM-DD HH:MM · N issues` label format (D-09), modelVersion hidden in dropdown (D-10)
- **top-issues-list.tsx** — Ranked list with categoryLabel, group badge (safety=red/functional=orange/experience=gray), frequency, negativeCount, impactScore
- **analysis-view.tsx** — Overall summary card, per-issue cards with passenger quotes (orange left-border accent), recommendations with category badge. modelVersion + timestamp shown here (D-10 detail view)
- **insight-client.tsx** — Orchestrator: D-02 layout order (selector → top issues → generate button → analysis area), auto-loads latest snapshot on mount, toast on success/failure

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed `as const` readonly array incompatibility with Anthropic SDK**
- **Found during:** Task 1 TypeScript check
- **Issue:** `GENERATE_INSIGHT_TOOL` used `} as const` making `required` arrays readonly, but Anthropic SDK types expect mutable `string[]`
- **Fix:** Removed outer `as const`, added `as string[]` to each `required` array — matches the existing `CLASSIFY_TOOL` pattern in the same file
- **Files modified:** src/lib/ai.ts
- **Commit:** 4fb3293

**2. [Rule 2 - Convention] Replaced raw quote characters with HTML entities in JSX**
- **Found during:** Task 3 — ESLint/React no-unescaped-entities convention
- **Fix:** Used `&ldquo;` / `&rdquo;` in analysis-view.tsx and insight-client.tsx for quoted strings in JSX
- **Files modified:** src/app/insight/analysis-view.tsx, src/app/insight/insight-client.tsx

## Note for Plan 04-03 (Vercel Deploy)

Both `/api/admin/classify` and `/api/insight/generate` require `maxDuration = 60` on Vercel Pro plan (both already set). Standard Hobby plan has 10s limit — verify Pro tier is active or reduce batch size.

The `runtime = "nodejs"` export is set on all four `/api/insight/*` routes — required for Prisma PG adapter compatibility on Vercel Edge/Node runtime selection.

## Known Stubs

None. All data flows are wired: Top Issues loads from DB via `rankTopIssues()`, generate calls real Claude API, snapshots load from DB, all client components receive live data from hooks.

## Self-Check: PASSED
