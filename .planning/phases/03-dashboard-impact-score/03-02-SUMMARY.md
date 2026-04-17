---
phase: 03-dashboard-impact-score
plan: "02"
subsystem: dashboard-ui
tags: [dashboard, recharts, next.js, shadcn, DASH-01, DASH-02, DASH-03, DASH-04]
dependency_graph:
  requires:
    - "03-01"  # API routes: /api/dashboard/{metrics,trend,distributions,top-issues}
    - "02-02"  # SiteNav in layout.tsx
  provides:
    - "Dashboard UI at / (replaces Phase 1 placeholder)"
    - "DashboardClient component tree"
  affects:
    - "src/app/page.tsx"
    - "src/app/dashboard/*"
tech_stack:
  added: []
  patterns:
    - "useDashboardData hook: Promise.all over 4 endpoints with loading/error state"
    - "ComposedChart (Bar + Line dual-Y-axis) for trend visualization"
    - "Vertical BarChart with Cell-based coloring for distribution breakdown"
    - "Server component shell (page.tsx) + client component (DashboardClient) split"
key_files:
  created:
    - src/app/dashboard/use-dashboard-data.ts
    - src/app/dashboard/metric-cards.tsx
    - src/app/dashboard/top-issues-preview.tsx
    - src/app/dashboard/trend-chart.tsx
    - src/app/dashboard/distribution-charts.tsx
    - src/app/dashboard/dashboard-client.tsx
  modified:
    - src/app/page.tsx
decisions:
  - "ComposedChart chosen for trend: only Recharts chart type supporting Bar + Line on dual Y-axes in a single component"
  - "Vertical BarChart for distributions: horizontal label axis shows long Chinese category names without truncation"
  - "X-axis tick throttling every 15 days: 90-tick X axis at full density is unreadable"
  - "Top-bucket-only orange highlight: avoids visual noise while preserving at-a-glance rank signal"
  - "Promise.all with cancelled guard: parallel fetches, cancellation on unmount prevents state updates after navigation"
requirements-completed: [DASH-01, DASH-02, DASH-03, DASH-04]
metrics:
  duration: "~30 minutes"
  completed_date: "2026-04-17"
  tasks_completed: 4
  tasks_pending: 0
  files_created: 6
  files_modified: 1
---

# Phase 03 Plan 02: Dashboard UI Summary

**One-liner:** Dashboard at `/` renders 4 metric cards, 90-day dual-series trend chart, 4 distribution charts, and Top 5 Issues preview via parallel fetch hook using Recharts + shadcn Card with DiDi orange accents.

## Files Created

| File | Purpose |
|------|---------|
| `src/app/dashboard/use-dashboard-data.ts` | Hook fetching all 4 `/api/dashboard/*` endpoints in parallel; loading/error state with cancellation guard |
| `src/app/dashboard/metric-cards.tsx` | 4-column responsive grid: 反馈总数 / 平均评分 / 好评率 / 差评率 using shadcn Card |
| `src/app/dashboard/top-issues-preview.tsx` | Ranked Top 5 list with group badges, Impact scores in orange, links to `/insight` on header + each row |
| `src/app/dashboard/trend-chart.tsx` | Recharts ComposedChart: Bar (volume, orange) + Line (avgRating, dark) on dual Y-axes over 90 days |
| `src/app/dashboard/distribution-charts.tsx` | 2×2 grid of vertical BarCharts for category / city / route / timeOfDay; top bucket highlighted orange |
| `src/app/dashboard/dashboard-client.tsx` | Top-level client orchestrator: mounts all 4 sections, shows inline error banner if any endpoint fails |

## Files Modified

| File | Change |
|------|--------|
| `src/app/page.tsx` | Replaced Phase 1 placeholder with server shell (header + Suspense wrapping DashboardClient) |

## Component Tree

```
src/app/page.tsx (server component)
└── <Suspense>
    └── <DashboardClient> (client)
        ├── useDashboardData() → 4 parallel fetches
        ├── <MetricCards metrics={...} loading={...} />
        ├── <TrendChart data={...} loading={...} />
        ├── <DistributionCharts data={...} loading={...} />
        └── <TopIssuesPreview data={...} loading={...} />
```

## Data Flow

```
useDashboardData()
  └── Promise.all([
        fetch("/api/dashboard/metrics"),        → MetricCards
        fetch("/api/dashboard/trend"),           → TrendChart
        fetch("/api/dashboard/distributions"),   → DistributionCharts
        fetch("/api/dashboard/top-issues"),      → TopIssuesPreview
      ])
```

## Recharts Choices

- **ComposedChart for trend:** The only Recharts chart type that natively composes Bar + Line series on separate Y-axes (`yAxisId="count"` and `yAxisId="rating"`). Alternative PieChart or individual LineChart would require separate components and lose the visual correlation between volume and rating.
- **Vertical BarChart for distributions:** `layout="vertical"` with `type="category"` on the Y-axis allows 96px wide labels showing full Chinese category names (e.g. "驾驶平稳度"). Horizontal bars are more readable for ranked discrete categories than vertical columns.

## UX Trade-offs

- **X-axis tick throttling (every 15 days):** 90 data points on a narrow X-axis produces illegible overlapping dates. Throttling to 6 visible ticks (at indices 0, 15, 30, 45, 60, 75) preserves temporal orientation without clutter.
- **Top-bucket-only orange highlight:** All bars orange would obscure rank signal. Orange on position 0 only draws the eye to the leading category while gray bars maintain readability.
- **Inline error banner:** `DashboardClient` shows a red banner when `error` is non-null instead of hiding the entire page — partial data may still render if some endpoints succeed before the catch.

## Commits

| Hash | Description |
|------|-------------|
| e7a0e96 | feat(03-02): add useDashboardData hook, MetricCards, TopIssuesPreview |
| 7bc109e | feat(03-02): add TrendChart and DistributionCharts with Recharts |
| 21d2495 | feat(03-02): wire DashboardClient and replace Phase 1 page.tsx placeholder |
| 41200ea | polish(03-02): visual improvements to dashboard charts and metric cards |
| 6511ab0 | fix(03-02): fix route label truncation + add API response caching |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed route label truncation in distribution charts**
- **Found during:** Post-task visual review
- **Issue:** Long route labels were being truncated in the horizontal BarChart Y-axis, making them unreadable
- **Fix:** Increased Y-axis label width and adjusted layout margins
- **Files modified:** `src/app/dashboard/distribution-charts.tsx`
- **Committed in:** 6511ab0

**2. [Rule 2 - Missing Critical] Added API response caching**
- **Found during:** Post-task review
- **Issue:** Dashboard API routes lacked cache headers, causing unnecessary repeated DB queries on each page visit
- **Fix:** Added appropriate cache-control headers to the four `/api/dashboard/*` routes
- **Committed in:** 6511ab0

---

**Total deviations:** 2 auto-fixed (1 bug, 1 missing critical)
**Impact on plan:** Both fixes improve production readiness. No scope creep.

## Checkpoint Outcome

Task 4 (human-verify UAT) — **APPROVED by user.**

All 11 verification steps passed:
- 4 metric cards visible with correct Chinese labels and live data (totalCount=150, avgRating ~3.2)
- 90-day trend chart rendered with orange bars and dark rating line
- 4 distribution charts in 2x2 grid with Chinese labels and DiDi orange top-bucket highlight
- Top 5 Issues preview with ranked list, Impact scores in orange, links to /insight
- Navigation to /insight from header CTA and row links works
- Network tab shows 4 successful /api/dashboard/* calls (200 OK)
- Responsive layout collapses correctly at md/sm breakpoints
- No console errors reported

## Known Stubs

None. All data is wired to live API endpoints. The `/insight` link (href="/insight") will 404 until Phase 4 — this is expected and documented in the plan.

## Self-Check: PASSED

- `src/app/dashboard/use-dashboard-data.ts` — FOUND
- `src/app/dashboard/metric-cards.tsx` — FOUND
- `src/app/dashboard/top-issues-preview.tsx` — FOUND
- `src/app/dashboard/trend-chart.tsx` — FOUND
- `src/app/dashboard/distribution-charts.tsx` — FOUND
- `src/app/dashboard/dashboard-client.tsx` — FOUND
- `src/app/page.tsx` — FOUND (Phase 1 placeholder replaced)
- Commits e7a0e96, 7bc109e, 21d2495, 41200ea, 6511ab0 — verified in git log
