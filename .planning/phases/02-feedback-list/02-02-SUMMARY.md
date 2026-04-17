---
phase: 02-feedback-list
plan: "02"
subsystem: ui
tags: [nextjs, react, tailwind, shadcn, base-ui, url-state, vitest]

# Dependency graph
requires:
  - phase: 02-feedback-list
    plan: "01"
    provides: "/api/feedback route + FeedbackListQuery / FeedbackListResponse types"
provides:
  - "src/app/feedback/page.tsx — server component shell"
  - "src/app/feedback/feedback-list-client.tsx — top-level client component"
  - "src/app/feedback/use-feedback-query.ts — URL state + fetch hooks"
  - "src/app/feedback/filter-bar.tsx — horizontal filter bar (D-01)"
  - "src/app/feedback/active-filters.tsx — removable filter chips (D-04)"
  - "src/app/feedback/feedback-table.tsx — 8-column compact table (D-05/D-06/D-07)"
  - "src/app/feedback/pagination-controls.tsx — numbered pagination with DiDi orange (D-12)"
  - "src/app/feedback/feedback-query.ts — pure URL<->FeedbackListQuery serialization"
  - "src/app/feedback/feedback-query.test.ts — 20 Vitest cases for serialization utilities"
affects:
  - "02-03 — detail sheet wires into FeedbackListClient via onRowClick stub"

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "URL-encoded filter state via Next.js useSearchParams + router.replace (D-10)"
    - "Client fetch with AbortController for race-condition-safe filter changes (D-11)"
    - "base-ui Select onValueChange receives string | null — null-guard required"
    - "base-ui PopoverTrigger has no asChild — use className directly or render prop"
    - "Pure serialization utilities co-located with route for unit testing without React"

key-files:
  created:
    - src/app/feedback/feedback-query.ts
    - src/app/feedback/feedback-query.test.ts
    - src/app/feedback/page.tsx
    - src/app/feedback/use-feedback-query.ts
    - src/app/feedback/filter-bar.tsx
    - src/app/feedback/active-filters.tsx
    - src/app/feedback/feedback-table.tsx
    - src/app/feedback/pagination-controls.tsx
    - src/app/feedback/feedback-list-client.tsx
  modified: []

key-decisions:
  - "base-ui Select.onValueChange signature is (string | null, eventDetails) — null-guard added to handleSingleSelect"
  - "base-ui PopoverTrigger has no asChild prop — trigger styled with className directly instead of wrapping a Button"
  - "filterBar uses single-select dropdowns (not multi) per UX spec — selecting one city replaces prior city selection"
  - "serializeQueryToSearchParams omits defaults (page=1, pageSize=20, sort=tripDate_desc) to keep URL clean"
  - "buildQueryString always includes page/pageSize/sort for explicit /api/feedback debugging"

patterns-established:
  - "Route-collocated pure utils: feedback-query.ts has zero React imports, full Vitest coverage"
  - "URL↔state sync: useFeedbackQuery reads from useSearchParams, writes via router.replace with scroll:false"
  - "Fetch cancellation: useFeedbackData uses AbortController to cancel in-flight requests on re-render"
  - "DiDi orange #FF6600 on active state: rating toggle buttons, active pagination page, 清除全部 action"

requirements-completed: [LIST-01, LIST-02, LIST-04, LIST-05]

# Metrics
duration: 10min
completed: 2026-04-17
---

# Phase 02 Plan 02: Feedback List UI Summary

**Paginated filterable feedback list at /feedback with URL-encoded state, immediate-fetch filters, 8-column table with AI tags, removable filter chips, and DiDi orange pagination — wired to /api/feedback from plan 02-01**

## Performance

- **Duration:** ~10 min
- **Started:** 2026-04-17T06:35:00Z
- **Completed:** 2026-04-17T06:45:30Z
- **Tasks:** 2 (TDD task + UI implementation task)
- **Files created:** 9

## Accomplishments

- Pure URL serialization utilities (feedback-query.ts) with 20 Vitest cases covering parse/serialize round-trips, edge cases, and filter add/remove/clear ops
- Complete /feedback page with horizontal filter bar (city, channel, category, severity, date range, rating toggles, sort) — all filters immediately re-fetch without Apply button (D-02)
- 8-column compact Table with skeleton loading, 2-line excerpt, rating/category/severity/sentiment badges, DiDi orange #FF6600 active states
- URL-encoded filter state via useSearchParams + router.replace — browser back button preserves view (D-10)

## Task Commits

Each task was committed atomically:

1. **Task 1: Pure URL<->FeedbackListQuery serialization + Vitest coverage** - `2c39a41` (feat)
2. **Task 2: Build React UI — page, hooks, FilterBar, ActiveFilters, FeedbackTable, PaginationControls, FeedbackListClient** - `8cba4a9` (feat)

## Files Created

- `src/app/feedback/feedback-query.ts` — Pure (de)serialization: parseQueryFromSearchParams, serializeQueryToSearchParams, buildQueryString, countActiveFilters, clearAllFilters, removeFilter
- `src/app/feedback/feedback-query.test.ts` — 20 Vitest cases: defaults, enum validation, round-trips, edge cases, filter ops
- `src/app/feedback/page.tsx` — Server component with 反馈列表 heading and Suspense-wrapped FeedbackListClient
- `src/app/feedback/use-feedback-query.ts` — useFeedbackQuery (URL state) + useFeedbackData (fetch with AbortController)
- `src/app/feedback/filter-bar.tsx` — Horizontal filter bar: city/channel/category/severity selects, date range Popover+Calendar, rating toggle buttons (#FF6600 active), route Input, sort Select
- `src/app/feedback/active-filters.tsx` — Removable chip tags with X button, total count display, 清除全部 (#FF6600) action
- `src/app/feedback/feedback-table.tsx` — 8-col Table: rating badge, line-clamp-2 excerpt, city, channel, date, category badge, severity badge (D-14 colors), sentiment badge (D-15 colors), skeleton rows
- `src/app/feedback/pagination-controls.tsx` — Numbered pagination with window, prev/next, #FF6600 active page
- `src/app/feedback/feedback-list-client.tsx` — Top-level client component composing all sub-components; onRowClick stub for plan 02-03

## Decisions Made

- **base-ui API differences from Radix UI:** base-ui Select `onValueChange` signature is `(value: string | null, eventDetails) => void` — null-guard added. base-ui `PopoverTrigger` has no `asChild` prop — used `className` directly on the trigger for styling instead.
- **Single-select dropdowns:** Filter bar uses single-value selects (not multi) — simpler UX; selecting a new value replaces the current filter value.
- **URL serialization omits defaults:** `serializeQueryToSearchParams` skips page=1, pageSize=20, sort=tripDate_desc to keep URLs clean for sharing. `buildQueryString` always includes them for explicit API debugging.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed base-ui Select onValueChange null-type mismatch**
- **Found during:** Task 2 (TypeScript check)
- **Issue:** base-ui `onValueChange` passes `string | null` but plan code typed handler as `(raw: string) => void` — TypeScript error
- **Fix:** Changed handler signatures to accept `string | null` and added null guard at entry point
- **Files modified:** src/app/feedback/filter-bar.tsx
- **Verification:** `npx tsc --noEmit` exits 0
- **Committed in:** `8cba4a9`

**2. [Rule 1 - Bug] Replaced asChild on PopoverTrigger with direct className styling**
- **Found during:** Task 2 (TypeScript check)
- **Issue:** base-ui `PopoverTrigger` does not support `asChild` prop — TypeScript error
- **Fix:** Removed `asChild` and `<Button>` wrapper; applied equivalent Tailwind classes directly on `<PopoverTrigger>`
- **Files modified:** src/app/feedback/filter-bar.tsx
- **Verification:** `npx tsc --noEmit` exits 0, `npm run build` succeeds
- **Committed in:** `8cba4a9`

---

**Total deviations:** 2 auto-fixed (both Rule 1 — base-ui API surface differences from Radix UI assumed by plan)
**Impact on plan:** Minimal — only the popover trigger styling approach changed. All functionality and visual intent preserved.

## Issues Encountered

- base-ui component API differs from Radix UI in two places: `onValueChange` null-type and no `asChild` on PopoverTrigger. Both resolved inline during TypeScript check phase.

## Known Stubs

- `handleRowClick` in `feedback-list-client.tsx` is a no-op stub — plan 02-03 wires the detail Sheet here.

## Next Phase Readiness

- /feedback is fully functional: renders data from /api/feedback, all filters work, URL state persists
- plan 02-03 needs only to import `FeedbackListClient` changes and wire the `onRowClick` callback to a Sheet component
- No blockers

---
*Phase: 02-feedback-list*
*Completed: 2026-04-17*
