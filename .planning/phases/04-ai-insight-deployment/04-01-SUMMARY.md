---
phase: 04-ai-insight-deployment
plan: "01"
subsystem: ai-classification
tags: [ai, classification, batch, cli, api-route, vitest]
dependency_graph:
  requires: []
  provides:
    - src/lib/ai.ts::classifyBatch
    - src/lib/ai.ts::classifyMissing
    - src/lib/ai.ts::MODEL_VERSION
    - scripts/classify.ts
    - POST /api/admin/classify
  affects:
    - Phase 04 Plan 02 (insight page consumes real AI classifications)
    - Phase 04 Plan 03 (deployment uses POST /api/admin/classify for post-deploy classification)
tech_stack:
  added: []
  patterns:
    - Anthropic forced tool_use with Zod validation for structured AI output
    - vi.hoisted() pattern to hoist mock factories before module initialization in Vitest
key_files:
  created:
    - src/lib/ai.test.ts
    - scripts/classify.ts
    - src/app/api/admin/classify/route.ts
  modified:
    - src/lib/ai.ts
    - package.json
decisions:
  - "MODEL_VERSION='claude-sonnet-4-6-v1' distinguishes real AI classifications from Phase 1 seed synthetic data ('seed-deterministic-v1')"
  - "null as const not valid TypeScript for Prisma where clause — use explicit WhereClause type instead"
  - "CLASSIFY_TOOL required fields must be mutable string[] not readonly tuple to satisfy Anthropic SDK types"
  - "vi.hoisted() required to hoist createMock reference before MockAnthropic class field initializer executes"
metrics:
  duration: 4min
  completed_date: "2026-04-17"
  tasks_completed: 3
  files_changed: 5
---

# Phase 04 Plan 01: Batch AI Classification Pipeline Summary

Built the batch AI classification pipeline — `classifyBatch()` + `classifyMissing()` in `src/lib/ai.ts`, a `npm run classify` CLI entry, and a `POST /api/admin/classify` route — all sharing the same core function. Overwrites Phase 1 synthetic seed enrichment with real Claude classifications via forced tool_use and Zod validation.

## What Was Built

### New exports added to `src/lib/ai.ts`

| Export | Signature | Purpose |
|--------|-----------|---------|
| `MODEL_VERSION` | `const = "claude-sonnet-4-6-v1"` | Distinguishes real AI rows from seed marker `seed-deterministic-v1` |
| `classifyBatch` | `(rows: ClassifyInput[]) => Promise<ClassifyResult[]>` | Sends a batch to Claude via forced tool_use; Zod-validates response; unknown category falls back to `other` |
| `classifyMissing` | `(opts?: ClassifyMissingOptions) => Promise<{processed: number}>` | Queries Feedback rows lacking enrichment OR with seed marker; chunks into batches of 20; upserts results |
| `ClassifyInput` | interface | `{id, rating, feedbackText, city, feedbackSource}` |
| `ClassifyResult` | type (Zod inferred) | `{feedbackId, category, sentiment, severity, issueTags, confidence}` |

### MODEL_VERSION vs seed marker
- `seed-deterministic-v1` — Phase 1 synthetic enrichment; disposable
- `claude-sonnet-4-6-v1` — real AI classifications; distinguishable via `SELECT DISTINCT model_version FROM ai_enrichment`

### D-14 OR filter pattern (for downstream reference)
```typescript
// classifyMissing with overwriteSeed=true uses:
{
  OR: [
    { enrichment: null },
    { enrichment: { modelVersion: "seed-deterministic-v1" } },
  ]
}
// with upsert (not create) to overwrite existing seed rows
```

### Entry points
- `npm run classify` → `scripts/classify.ts` → `classifyMissing({ overwriteSeed })`
- `POST /api/admin/classify` → `src/app/api/admin/classify/route.ts` → `classifyMissing({ overwriteSeed: true })`

### Actual classify run against real DB
**Not run in this plan.** All 150 seed rows still carry `modelVersion='seed-deterministic-v1'`. Plan 04-02 consumer should run `POST /api/admin/classify` (or `npm run classify`) with real `ANTHROPIC_API_KEY` and `DATABASE_URL` set before relying on real classifications.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] TypeScript errors in CLASSIFY_TOOL input_schema**
- **Found during:** Task 1 TypeScript check
- **Issue:** `required: ["results"] as const` produces `readonly ["results"]` which is not assignable to Anthropic SDK's expected `string[]` type
- **Fix:** Changed `required` fields to `as string[]` cast; spread `CATEGORY_VALUES` with `[...CATEGORY_VALUES] as string[]`
- **Files modified:** `src/lib/ai.ts`
- **Commit:** f28157e

**2. [Rule 1 - Bug] TypeScript error with `null as const` in Prisma where clause**
- **Found during:** Task 1 TypeScript check
- **Issue:** `{ enrichment: null as const }` — TypeScript error TS1355: `const` assertion only valid on literals, not references
- **Fix:** Defined explicit `WhereClause` union type and removed `as const` from null values
- **Files modified:** `src/lib/ai.ts`
- **Commit:** f28157e

**3. [Rule 1 - Bug] Vitest mock hoisting issue with `createMock` referenced in class field initializer**
- **Found during:** Task 1 test execution (GREEN phase)
- **Issue:** `vi.fn()` defined before `vi.mock()` block but class field `messages = { create: createMock }` executes before hoisted variable is initialized
- **Fix:** Used `vi.hoisted()` to declare `createMock` in a hoisted factory; ensures it's available when MockAnthropic class initializes
- **Files modified:** `src/lib/ai.test.ts`
- **Commit:** f28157e

## Self-Check: PASSED

| Check | Result |
|-------|--------|
| `src/lib/ai.ts` exists | FOUND |
| `src/lib/ai.test.ts` exists | FOUND |
| `scripts/classify.ts` exists | FOUND |
| `src/app/api/admin/classify/route.ts` exists | FOUND |
| commit f28157e exists | FOUND |
| commit 3d02908 exists | FOUND |
| commit 0946eaa exists | FOUND |
| 3 Vitest tests pass | PASSED |
| `npx tsc --noEmit` exits 0 | PASSED |
| `npm run build` exits 0 | PASSED |
| 0 scattered AI calls in src/app + src/components | PASSED |
