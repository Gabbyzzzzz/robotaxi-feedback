---
phase: quick-260417-tvd
plan: 01
subsystem: ui-polish
tags: [nav, charts, scroll-tracking, ui-fixes]
requires: []
provides:
  - "SiteNav client component with branded logo + usePathname active highlighting"
  - "Dashboard bar charts with 10-shade orange gradient (darkest at rank #1)"
  - "Dashboard donut chart with 6-hue distinguishable palette"
  - "InsightSubNav scroll-position tracking that tolerates late-mounted sections"
affects:
  - "src/components/site-nav.tsx"
  - "src/app/dashboard/distribution-charts.tsx"
  - "src/app/insight/insight-sub-nav.tsx"
tech-stack:
  added: []
  patterns:
    - "usePathname() for client-side active-route detection"
    - "requestAnimationFrame-throttled scroll listener with per-tick getBoundingClientRect re-query"
key-files:
  created:
    - "src/app/insight/insight-sub-nav.tsx"
  modified:
    - "src/components/site-nav.tsx"
    - "src/app/dashboard/distribution-charts.tsx"
decisions:
  - "Scroll-position over IntersectionObserver for InsightSubNav — IO root-margin tuning is fragile when sections mount asynchronously; per-tick getBoundingClientRect at 60fps is cheap for 4 elements and naturally handles late-rendering"
  - "Hue-varied donut palette (orange/blue/green/purple/amber/gray) — 4 shades of orange visually flatten a donut with 4 cities; hue variety makes city comparison immediately readable while keeping brand orange on slice #1"
  - "Monochrome orange ramp for bar charts — ordinal (ranked) data calls for lightness variation; hue shift would imply categorical difference where none exists"
metrics:
  duration: "4min"
  completed: "2026-04-17"
  tasks_completed: 3
  files_touched: 3
---

# Phase quick-260417-tvd Plan 01: 4 UI Fixes — Nav Active Link + Logo + Chart Colors + Insight Scroll Tracking Summary

Converted SiteNav to a client component with a branded two-tone logo and #FF6600 active-route highlighting via `usePathname`; replaced the "#1 orange, rest gray" bar-chart coloring with a 10-shade orange gradient; gave the city donut a 6-hue palette; and rewrote InsightSubNav's active-section detection from IntersectionObserver to requestAnimationFrame-throttled scroll-position math that re-queries DOM nodes each tick, fixing the "active link stuck on Top Issues" bug caused by asynchronously-mounted analysis sections.

## Files Changed

| File                                            | Status   | Lines | Notes                                                           |
| ----------------------------------------------- | -------- | ----- | --------------------------------------------------------------- |
| `src/components/site-nav.tsx`                   | modified | 49    | Added `"use client"`, usePathname, two-tone logo spans          |
| `src/app/dashboard/distribution-charts.tsx`     | modified | 163   | BAR_SHADES + BAR_FALLBACK, hue-varied DONUT_COLORS              |
| `src/app/insight/insight-sub-nav.tsx`           | created* | 83    | Rewrote scroll tracking; file was untracked pre-plan            |

\*The insight-sub-nav.tsx file existed on disk but was untracked in git at plan start (`??` in status). The initial commit for this file happens in Task 3.

## Commits

| Task | Hash      | Message                                                                          |
| ---- | --------- | -------------------------------------------------------------------------------- |
| 1    | `a702b80` | feat(quick-260417-tvd-01): convert SiteNav to client component with logo + active link |
| 2    | `071c511` | feat(quick-260417-tvd-02): apply orange gradient to bar charts + expand donut palette  |
| 3    | `e5d4435` | feat(quick-260417-tvd-03): rewrite InsightSubNav active tracking via scroll position    |

## Before / After — Color Palettes

### Bar charts (HBarBlock + VBarBlock)

Before:
```
rank #1: #FF6600 (brand orange)
rank #2+: #6B7280 (gray) — for every other bar
```
Result: visual hierarchy collapses to "#1 vs everyone else" — no gradation between #2 and #10.

After:
```
BAR_SHADES = [
  "#CC4F00", // rank #1 — darkest
  "#E65A00",
  "#FF6600", // brand accent
  "#FF7A1F",
  "#FF8F3D",
  "#FFA55C",
  "#FFBB7A",
  "#FFCF9A",
  "#FFDFB8",
  "#FFEAD1", // rank #10 — lightest
];
BAR_FALLBACK = "#FFEAD1"; // buckets past index 9
```
Result: continuous gradient communicates ordinal rank across all 10 buckets. The 4-bucket time-of-day chart naturally picks the top 4 (darkest) shades.

### Donut chart (DonutBlock)

Before:
```
["#FF6600", "#FF8533", "#FFAA66", "#FFD199", "#6B7280", "#9CA3AF"]
// 4 shades of orange + 2 grays → city slices blur into each other
```

After:
```
[
  "#FF6600", // brand orange — largest slice (rank #1 city)
  "#1F6FEB", // blue
  "#16A34A", // green
  "#A855F7", // purple
  "#F59E0B", // amber
  "#6B7280", // gray — smallest / "其他"
]
```
Result: 4 cities each get a distinct hue; brand orange stays on the #1 slice.

## Scroll-Position Approach — Why It Replaces IntersectionObserver

Three bugs in the original IntersectionObserver:
1. **Late-mount blindness** — `SECTIONS.forEach` runs `document.getElementById` once at mount; `#summary`, `#detail`, `#recommendations` don't exist at that moment (they render only after a snapshot is generated). Those 3 of 4 sections are never observed.
2. **Aggressive root-margin gap** — `"-80px 0px -55% 0px"` can leave zero sections intersecting mid-scroll, freezing `active` on whatever was last seen (usually "top-issues" from page load).
3. **DOM-order coupling** — the `order.find(has-intersecting)` picked the first DOM-ordered id; fine for this layout but fragile to reordering.

The new approach:
- `computeActive()` re-queries `document.getElementById` every tick — late-mounted sections are picked up automatically with zero re-observer plumbing.
- Picks "last section whose `top - 80 <= 1`" — this is monotonic in scroll position, so there are no gaps.
- Throttled via `requestAnimationFrame` + `passive: true` scroll listener — negligible cost for 4 `getBoundingClientRect` calls per frame.

No offset tuning was needed. The `OFFSET = 80` matches the existing `scrollMarginTop: 80px` on each section anchor, so click-to-anchor navigation lands the top of a section flush with the nav and triggers the active highlight cleanly.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] TypeScript narrowing on SECTIONS literal ids**
- **Found during:** Task 3 verification (`npx tsc --noEmit`)
- **Issue:** The plan-provided snippet used `filter((x): x is { id: string; top: number } => x !== null)` which conflicts with the narrow literal-union type produced by `SECTIONS as const` (`"top-issues" | "summary" | "detail" | "recommendations"`). TS2677 + downstream TS18047 errors.
- **Fix:** Replaced the `.map(...).filter(type-predicate)` with a simple `for...of` loop that pushes into a `Pos[]` array typed via `(typeof SECTIONS)[number]["id"]`. Functionally identical, no late-mounting behavior change, TS clean.
- **Files modified:** `src/app/insight/insight-sub-nav.tsx`
- **Commit:** rolled into Task 3 commit `e5d4435`

### Lint Command Substitution

The plan prescribed `npx next lint --file src/components/site-nav.tsx` for Task 1 verification. Next.js in this repo doesn't accept the `--file` flag (`error: unknown option '--file'`), so I used `npx eslint <file>` directly — same underlying ESLint engine, identical rule set, clean output. Not a scope change; documenting for transparency.

## Self-Check: PASSED

- `src/components/site-nav.tsx` exists — FOUND (49 lines, `"use client"` at line 1, `usePathname` imported from `next/navigation`)
- `src/app/dashboard/distribution-charts.tsx` exists — FOUND (163 lines, BAR_SHADES + BAR_FALLBACK + new DONUT_COLORS present)
- `src/app/insight/insight-sub-nav.tsx` exists — FOUND (83 lines, no IntersectionObserver, uses requestAnimationFrame + scroll listener)
- Commit `a702b80` — FOUND on `main`
- Commit `071c511` — FOUND on `main`
- Commit `e5d4435` — FOUND on `main`
- TypeScript clean: `npx tsc --noEmit` exits 0
- ESLint clean on all 3 files: exits 0

## Known Stubs

None — this plan delivered finished behavior changes, no placeholder data or wiring.

## Pending

Awaiting human-verify checkpoint (13 behavioral checks on localhost:3000). No state updates or roadmap updates occur for quick tasks per the plan constraints.
