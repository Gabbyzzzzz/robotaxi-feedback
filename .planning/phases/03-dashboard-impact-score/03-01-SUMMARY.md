---
phase: 03-dashboard-impact-score
plan: "01"
subsystem: dashboard-data-layer
tags: [api, dashboard, impact-score, prisma, vitest, tdd]
dependency_graph:
  requires: [02-feedback-list]
  provides: [dashboard-api-routes, impact-score-formula, dashboard-types]
  affects: [03-02-dashboard-ui]
tech_stack:
  added: []
  patterns: [pure-helper-tdd, prisma-groupby, js-side-aggregation, type-only-client-imports]
key_files:
  created:
    - src/lib/impact-score.ts
    - src/lib/impact-score.test.ts
    - src/types/dashboard.ts
    - src/app/api/dashboard/dashboard-query.ts
    - src/app/api/dashboard/dashboard-query.test.ts
    - src/app/api/dashboard/metrics/route.ts
    - src/app/api/dashboard/trend/route.ts
    - src/app/api/dashboard/distributions/route.ts
    - src/app/api/dashboard/top-issues/route.ts
  modified:
    - src/lib/constants.ts
decisions:
  - "CATEGORY_GROUP_WEIGHTS is separate from SEVERITY_WEIGHTS — former is keyed by category group (safety/functional/experience), latter by per-row severity (critical/high/medium/low)"
  - "90-day trend uses JS-side bucketing over prisma.feedback.findMany (150 rows trivially cheap) instead of $queryRaw — avoids raw SQL and Neon pooler compatibility concerns"
  - "dashboard-query.ts co-located under app/api/dashboard/ as a non-route helper — pure functions with no DB side-effects allow Vitest coverage without DB mocking"
  - "TopIssueItem.negativeCount counts AIEnrichment rows with Feedback.rating in [1,2] (not sentiment=negative) — rating is ground truth, sentiment is AI-derived"
metrics:
  duration: "3 min"
  completed_date: "2026-04-17"
  tasks_completed: 3
  files_changed: 10
---

# Phase 3 Plan 01: Dashboard Data Layer Summary

**One-liner:** Dashboard API layer with CATEGORY_GROUP mapping, pure computeImpactScore helper (unit-tested), shared TypeScript response types, and four /api/dashboard/* GET routes backed by live Prisma queries.

## What Was Built

### CATEGORY_GROUP mapping (src/lib/constants.ts, extended)

| Category | Group | Weight |
|---|---|---|
| system_issue | safety | 3 |
| trust_safety | safety | 3 |
| driving_comfort | functional | 2 |
| pickup_experience | functional | 2 |
| route_planning | functional | 2 |
| cabin_environment | experience | 1 |
| positive_general | experience | 1 |
| other | experience | 1 |

Exported as `CATEGORY_GROUP` (Record<Category, CategoryGroup>) and `CATEGORY_GROUP_WEIGHTS` (Record<CategoryGroup, number>).

### Impact Score (src/lib/impact-score.ts)

Formula: `frequency × categoryWeight(category) × negativeRatio`

Three exported pure functions:
- `categoryToGroup(category)` → CategoryGroup
- `categoryWeight(category)` → number
- `computeImpactScore({ frequency, category, negativeRatio })` → number

### Impact Score Test Cases (src/lib/impact-score.test.ts, 8 tests)

| Test | Input | Expected |
|---|---|---|
| T1 | categoryToGroup("system_issue") | "safety" |
| T2 | categoryToGroup("driving_comfort") | "functional" |
| T3 | categoryToGroup("cabin_environment") | "experience" |
| T4 | categoryWeight("system_issue") | 3 |
| T5 | computeImpactScore({f:10, cat:"system_issue", nr:0.8}) | 24 |
| T6 | computeImpactScore({f:0, cat:"driving_comfort", nr:0.5}) | 0 |
| T7 | computeImpactScore({f:5, cat:"driving_comfort", nr:0}) | 0 |
| T8 | CATEGORY_GROUP exhaustiveness | all 8 categories covered |

### Dashboard API Types (src/types/dashboard.ts)

Exports: MetricsResponse, TrendPoint, TrendResponse, DistributionBucket, DistributionsResponse, TopIssueItem, TopIssuesResponse, CategoryGroup.

All imports from @prisma/client are `import type` — no runtime Prisma in client bundle.

### Four API Routes

| Route | Method | Response |
|---|---|---|
| /api/dashboard/metrics | GET | MetricsResponse: totalCount, avgRating, positiveRate, negativeRate |
| /api/dashboard/trend | GET | TrendResponse: 90 TrendPoints (count + avgRating per day) |
| /api/dashboard/distributions | GET | DistributionsResponse: byCategory, byCity, byRoute (top 10), byTimeOfDay (fixed order) |
| /api/dashboard/top-issues | GET | TopIssuesResponse: top 5 items by impactScore desc |

### Aggregation Helpers (src/app/api/dashboard/dashboard-query.ts)

Pure functions unit-tested by dashboard-query.test.ts (6 tests):
- `buildTrendWindow(today)` — 90 ISO dates oldest→newest
- `fillTrendBuckets(window, raw)` — merge DB hits into window slots
- `computeMetrics({ total, sumRating, positive, negative })` — safe division (no zero-divide)
- `rankTopIssues(rows, limit)` — sort by impactScore desc, frequency tiebreak, slice to limit

### Prisma Query Decisions

- **metrics**: 4 parallel `prisma.feedback.count/aggregate` calls via `Promise.all`
- **trend**: `prisma.feedback.findMany` with date range filter, JS-side bucketing (150 rows, trivially cheap; avoids `$queryRaw` and Neon pooler SQL mode constraints)
- **distributions**: 4 parallel `prisma.aIEnrichment.groupBy` + `prisma.feedback.groupBy` calls; timeOfDay output uses `TIME_OF_DAY_ORDER` to enforce fixed slot order
- **top-issues**: 2 parallel `prisma.aIEnrichment.groupBy` (total + negative-rated); merge in JS to compute Impact Score via `rankTopIssues`

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None. All routes return live Prisma data. The `/api/dashboard/trend` endpoint will return mostly zero-count days if the seed data's tripDate values fall outside the 90-day rolling window relative to today (2026-04-17 is within window since seed data uses recent dates).

## Test Results

| File | Tests | Result |
|---|---|---|
| src/lib/constants.test.ts | 20 | PASS |
| src/lib/impact-score.test.ts | 8 | PASS |
| src/app/api/dashboard/dashboard-query.test.ts | 6 | PASS |
| **Total** | **34** | **PASS** |

## Self-Check: PASSED
