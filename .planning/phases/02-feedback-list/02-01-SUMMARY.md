---
phase: 02-feedback-list
plan: 01
subsystem: api
tags: [nextjs, prisma, typescript, vitest, tailwind]

# Dependency graph
requires:
  - phase: 01-init
    provides: Prisma schema + Neon DB with 150 seeded Feedback+AIEnrichment rows

provides:
  - GET /api/feedback App Router route joining Feedback+AIEnrichment with filter/sort/pagination
  - src/types/feedback.ts shared contract types (FeedbackListItem, FeedbackListResponse, FeedbackListQuery, FeedbackSortKey)
  - Updated SEVERITY_BADGE_CLASS and SENTIMENT_BADGE_CLASS in constants.ts matching D-14/D-15 palette

affects:
  - 02-02 (feedback list UI page consumes /api/feedback and badge classes)
  - 02-03 (detail sheet uses FeedbackListItem type for field display)
  - future plans using severity/sentiment badge coloring

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "API route uses prisma.$transaction to fetch count+rows in single DB call"
    - "Filter params parsed defensively — invalid values silently ignored, never 5xx"
    - "Shared types module (src/types/feedback.ts) free of runtime Prisma imports for client-side bundle safety"
    - "toItem() maps Prisma row (Feedback & AIEnrichment) to plain serializable shape with ISO date strings"

key-files:
  created:
    - src/types/feedback.ts
    - src/app/api/feedback/route.ts
    - src/app/api/feedback/route.test.ts
  modified:
    - src/lib/constants.ts
    - src/lib/constants.test.ts

key-decisions:
  - "Badge palette migrated from emerald/slate/rose/amber to green/gray/red/yellow/orange per D-14/D-15 spec"
  - "toItem() parameter typed as Feedback & AIEnrichment to satisfy tsc --noEmit without complex inferred generics"
  - "pageSize clamped to max 100 to prevent DoS on unfiltered queries"
  - "dateTo end-of-day handled server-side (+24h-1ms) so callers send simple yyyy-mm-dd strings"

patterns-established:
  - "Enum filter parsing via parseEnumList<T>() with allowed-set whitelist — all unexpected values dropped"
  - "Sort key mapped to Prisma orderBy[] in buildOrderBy() switch — invalid sort silently falls back to tripDate_desc"

requirements-completed:
  - LIST-01
  - LIST-02
  - LIST-05

# Metrics
duration: 15min
completed: 2026-04-17
---

# Phase 02 Plan 01: Feedback List API — Data Plumbing Summary

**GET /api/feedback with 7 filter dimensions, 4 sort options, pagination, and shared TypeScript contract types — powering all of Phase 2's UI plans**

## Performance

- **Duration:** ~15 min
- **Started:** 2026-04-17T06:33:23Z
- **Completed:** 2026-04-17T06:37:00Z
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments

- Updated `SEVERITY_BADGE_CLASS` and `SENTIMENT_BADGE_CLASS` in `constants.ts` to match D-14/D-15 spec; removed emerald/slate/rose/amber; locked with 7 new Vitest assertions
- Created `src/types/feedback.ts` with `FeedbackListItem`, `FeedbackListResponse`, `FeedbackListQuery`, `FeedbackSortKey`, `DEFAULT_PAGE_SIZE`, `MAX_PAGE_SIZE` — importable by UI without runtime Prisma dep
- Built `GET /api/feedback` with all LIST-02 filters (rating, city, channel, category, severity, route contains, dateFrom/dateTo) + 4 sort keys + pagination via `prisma.$transaction` for single DB round-trip
- 14-case Vitest suite covers every filter, every sort, pagination pages, and invalid-value tolerance — all 49 tests pass, `tsc --noEmit` exits 0

## Task Commits

Each task was committed atomically:

1. **Task 1: Update badge class palette to D-14/D-15** - `9c7543d` (feat)
2. **Task 2: Add /api/feedback route + shared types + Vitest suite** - `5ee9313` (feat)

**Plan metadata:** (docs commit after SUMMARY)

## Files Created/Modified

- `src/lib/constants.ts` — SEVERITY_BADGE_CLASS and SENTIMENT_BADGE_CLASS updated to green/gray/red/yellow/orange
- `src/lib/constants.test.ts` — 7 new D-14/D-15 palette tests added
- `src/types/feedback.ts` — Shared API contract types (no runtime Prisma import)
- `src/app/api/feedback/route.ts` — Next.js GET handler, all filters + sort + pagination
- `src/app/api/feedback/route.test.ts` — 14 Vitest cases with mocked prisma

## Decisions Made

- Used `Feedback & AIEnrichment` explicit type union in `toItem()` parameter to satisfy TypeScript without complex inferred generics from `prisma.feedback.findMany`
- `pageSize` clamped to max 100 server-side to prevent expensive unfiltered queries
- `dateTo` end-of-day boundary (+24h-1ms) handled server-side so UI sends simple `yyyy-mm-dd` strings
- Invalid filter values are silently ignored and logged as warnings — endpoint never returns 5xx for bad params

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed TypeScript error in toItem() parameter type**
- **Found during:** Task 2 (running `npx tsc --noEmit` verification)
- **Issue:** `toItem(row)` parameter typed from `prisma.feedback.findMany` return type without `include`, so `enrichment` field didn't exist on the inferred type
- **Fix:** Added `type FeedbackWithEnrichment = Feedback & { enrichment: AIEnrichment | null }` and used it as the parameter type; imported `Feedback` and `AIEnrichment` from `@prisma/client`
- **Files modified:** `src/app/api/feedback/route.ts`
- **Verification:** `npx tsc --noEmit` exits 0, all 49 tests pass
- **Committed in:** `5ee9313` (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 — bug in TypeScript type annotation)
**Impact on plan:** Type-only fix, no behavior change. Required for `tsc --noEmit` acceptance criterion.

## Issues Encountered

None — all tasks executed cleanly after the TypeScript type fix.

## User Setup Required

None — no external service configuration required.

## Known Stubs

None — this plan is API + types only (no UI). The route returns real data from Neon DB. The `enrichment` field may be `null` for rows without AIEnrichment, but all 150 seeded rows have it.

## Next Phase Readiness

- `/api/feedback` is deployed and ready for plan 02-02 (UI list page) to call
- `FeedbackListItem` and `FeedbackListResponse` types exported from `src/types/feedback.ts` for UI import
- Badge classes in `constants.ts` are correct — plan 02-02 can use `SEVERITY_BADGE_CLASS` and `SENTIMENT_BADGE_CLASS` directly

---
*Phase: 02-feedback-list*
*Completed: 2026-04-17*
