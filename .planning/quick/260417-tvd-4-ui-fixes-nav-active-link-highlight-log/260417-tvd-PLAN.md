---
phase: quick-260417-tvd
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/components/site-nav.tsx
  - src/app/dashboard/distribution-charts.tsx
  - src/app/insight/insight-sub-nav.tsx
autonomous: false
requirements:
  - QUICK-UI-01
  - QUICK-UI-02
  - QUICK-UI-03

must_haves:
  truths:
    - "Clicking 'Robotaxi · 反馈管理' in the site nav navigates to /"
    - "The logo renders 'Robotaxi' in bold #FF6600 and '反馈管理' in a regular dark-gray weight"
    - "The nav link matching the current route is highlighted in #FF6600 (Dashboard on /, 反馈列表 on /feedback, AI 洞察 on /insight)"
    - "Dashboard bar charts (按问题分类 / 按路线 / 按时段) render a gradient of orange shades — rank #1 darkest, progressively lighter for lower ranks"
    - "Dashboard donut chart (按城市) renders distinctly different color shades for each slice"
    - "/insight sub-nav active link updates as user scrolls — correctly tracks whichever of top-issues / summary / detail / recommendations is in viewport"
  artifacts:
    - path: "src/components/site-nav.tsx"
      provides: "Client component with logo link + usePathname-based active highlighting"
      contains: "usePathname"
    - path: "src/app/dashboard/distribution-charts.tsx"
      provides: "Gradient orange shades for bar charts + expanded donut palette"
      contains: "BAR_SHADES"
    - path: "src/app/insight/insight-sub-nav.tsx"
      provides: "Fixed IntersectionObserver that correctly tracks scroll position"
      contains: "IntersectionObserver"
  key_links:
    - from: "src/components/site-nav.tsx"
      to: "next/navigation usePathname"
      via: "hook call in client component"
      pattern: "usePathname\\(\\)"
    - from: "src/app/insight/insight-sub-nav.tsx"
      to: "section elements with id=top-issues|summary|detail|recommendations"
      via: "IntersectionObserver observing DOM elements"
      pattern: "IntersectionObserver"
---

<objective>
Fix three interrelated UI issues on the Robotaxi feedback platform:
1. Site nav: make the brand a clickable logo with branded typography, and highlight the active route link in #FF6600.
2. Dashboard bar charts: replace the "only #1 is orange" coloring with a gradient of orange shades (darkest at rank #1, lighter going down). Give the donut chart (按城市) more distinct color shades.
3. /insight sub-nav: the IntersectionObserver currently keeps the active link stuck on "Top Issues"; rework it so the active link tracks whichever section is actually in the viewport as the user scrolls.

Purpose: Polish the visual hierarchy and navigation feedback after Phase 4 completion — these are the remaining cosmetic/interaction gaps reported during human-verify.
Output: Updated site-nav.tsx, distribution-charts.tsx, insight-sub-nav.tsx with verified behavior via a single human-verify checkpoint at the end.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@CLAUDE.md
@.planning/STATE.md
@src/components/site-nav.tsx
@src/app/layout.tsx
@src/app/dashboard/distribution-charts.tsx
@src/app/insight/insight-sub-nav.tsx
@src/app/insight/insight-client.tsx
@src/app/insight/analysis-view.tsx

<interfaces>
<!-- Key contracts the executor needs. Extracted from codebase — no exploration required. -->

From src/app/layout.tsx (already wraps all pages):
```tsx
<SiteNav />            // Renders once, every route
<div>{children}</div>  // All routes (/, /feedback, /insight)
```

From src/app/insight/insight-client.tsx (section IDs observed by sub-nav):
```tsx
<div id="top-issues"  style={{ scrollMarginTop: "80px" }} />  // rendered in InsightClient
<div id="summary"     style={{ scrollMarginTop: "80px" }} />  // rendered in AnalysisView
<div id="detail"      style={{ scrollMarginTop: "80px" }} />  // rendered in AnalysisView
<div id="recommendations" style={{ scrollMarginTop: "80px" }} />  // rendered in AnalysisView
```
Note: #summary / #detail / #recommendations only exist AFTER `current` is truthy (after first snapshot loads or is generated). Observer must tolerate this — `document.getElementById(id)` returns null pre-generation for 3 of the 4 IDs; current code already guards with `if (el)`. Fix must maintain this tolerance AND re-observe when sections appear (via MutationObserver or re-running observe on interval). Alternative: switch to scroll-position math using getBoundingClientRect() which naturally handles late-appearing elements.

From src/app/dashboard/distribution-charts.tsx (existing color constants to replace/extend):
```tsx
const ACCENT = "#FF6600";
const NEUTRAL = "#6B7280";
const DONUT_COLORS = ["#FF6600", "#FF8533", "#FFAA66", "#FFD199", "#6B7280", "#9CA3AF"];
// Current Bar Cell: fill={i === 0 ? ACCENT : NEUTRAL}  ← this is what must change
```

From Next.js:
```tsx
import { usePathname } from "next/navigation";
// Returns current route string, e.g. "/", "/feedback", "/insight"
// Requires "use client" directive at file top
```
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Convert SiteNav to client component with logo styling + active route highlighting</name>
  <files>src/components/site-nav.tsx</files>
  <action>
  Convert `src/components/site-nav.tsx` into a client component and implement two changes:

  1. **Add `"use client"`** at the top of the file (required for usePathname hook).

  2. **Logo styling** — Replace the brand Link content with two spans so Robotaxi and 反馈管理 can be styled independently:
     ```tsx
     <Link href="/" className="flex items-center gap-1 text-sm tracking-tight hover:opacity-80 transition-opacity">
       <span className="font-bold text-[#FF6600]">Robotaxi</span>
       <span className="text-gray-700 font-normal">· 反馈管理</span>
     </Link>
     ```
     - Keep the existing layout (`mx-auto max-w-screen-2xl px-6 h-12 flex items-center gap-6`).
     - Brand stays on the left, before the nav items. Already clickable to `/` — that behavior is preserved.

  3. **Active route highlighting** — Import usePathname and compute `isActive` per nav item:
     ```tsx
     import { usePathname } from "next/navigation";
     // ...
     const pathname = usePathname();
     // ...
     const isActive =
       it.href === "/" ? pathname === "/" : pathname.startsWith(it.href);
     ```
     Apply conditional classes:
     - Active: `text-[#FF6600] font-medium`
     - Inactive: `text-muted-foreground hover:text-foreground transition-colors`

     The `pathname === "/"` exact-match check for the Dashboard link prevents it from being highlighted on `/feedback` / `/insight` (which both startsWith "/" is true for any path).

  Keep the existing `items` array, `nav`/`ul` structure, and border. No other changes.

  WHY not server component: usePathname is a client-only hook. Adding "use client" is the minimum-diff approach; SiteNav is already a leaf component with no server-only behavior, so client-side rendering here has negligible perf impact.

  Addresses concerns: logo clickability + branded typography + active-state indication are all missing in the current nav; users have no visual cue for which page they're on.
  </action>
  <verify>
    <automated>npx tsc --noEmit && npx next lint --file src/components/site-nav.tsx</automated>
  </verify>
  <done>
  - File has `"use client"` directive at line 1
  - File imports `usePathname` from `next/navigation`
  - Brand Link renders `Robotaxi` (bold, #FF6600) and `· 反馈管理` (gray-700, normal) as separate spans
  - Each nav item conditionally applies `text-[#FF6600] font-medium` when its route matches pathname (with exact match for "/")
  - TypeScript and ESLint pass with no new errors
  </done>
</task>

<task type="auto">
  <name>Task 2: Apply gradient orange shades to bar charts + expand donut palette</name>
  <files>src/app/dashboard/distribution-charts.tsx</files>
  <action>
  Update `src/app/dashboard/distribution-charts.tsx` to give bar charts an orange gradient and improve donut color distinction.

  1. **Add a BAR_SHADES palette** near the top of the file (beside the existing ACCENT/NEUTRAL/DONUT_COLORS constants):
     ```tsx
     // Orange gradient for ranked bar charts — darkest at rank #1, progressively lighter
     const BAR_SHADES = [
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
     const BAR_FALLBACK = "#FFEAD1"; // for buckets past index 9
     ```
     Keep the existing `ACCENT` constant (used elsewhere via `text-[#FF6600]`).

  2. **Replace Bar Cell fill in HBarBlock (line ~42)** — change from:
     ```tsx
     <Cell key={b.key} fill={i === 0 ? ACCENT : NEUTRAL} />
     ```
     to:
     ```tsx
     <Cell key={b.key} fill={BAR_SHADES[i] ?? BAR_FALLBACK} />
     ```

  3. **Replace Bar Cell fill in VBarBlock (line ~79)** — identical change:
     ```tsx
     <Cell key={b.key} fill={BAR_SHADES[i] ?? BAR_FALLBACK} />
     ```
     The time-of-day chart has only 4 buckets so this picks the darkest 4 shades naturally.

  4. **Expand DONUT_COLORS for better distinction** — replace the existing 6-entry array with a more differentiated palette that still reads as on-brand (orange-anchored but with supporting hues for clear slice separation):
     ```tsx
     const DONUT_COLORS = [
       "#FF6600", // brand orange — largest slice
       "#1F6FEB", // blue
       "#16A34A", // green
       "#A855F7", // purple
       "#F59E0B", // amber
       "#6B7280", // gray — smallest / "其他"
     ];
     ```
     Rationale: the 4-city dataset (广州/上海/北京/武汉) benefits from distinctly-hued colors rather than 4 shades of orange which blur into each other on a donut. Brand orange stays on slice #1. This also handles the defensive `i % length` wrap.

  WHY not Recharts defaults: the current palette was "orange + 3 orange tints + 2 grays" which visually flattens the donut. Using hue variety makes city comparison immediately readable. Bar charts keep the monochrome orange ramp because they're ordinal (ranked) data — hue shifts would imply categorical difference.

  Do not touch the Pie component props, BarChart margins, or any other layout. Leave trend-chart.tsx and metric-cards.tsx untouched (they aren't in scope).
  </action>
  <verify>
    <automated>npx tsc --noEmit</automated>
  </verify>
  <done>
  - `BAR_SHADES` array with 10 orange shades (darkest first) exported/declared in the file
  - `BAR_FALLBACK` constant defined
  - Both HBarBlock and VBarBlock Bar Cells use `BAR_SHADES[i] ?? BAR_FALLBACK`
  - `DONUT_COLORS` replaced with 6-entry palette: `#FF6600, #1F6FEB, #16A34A, #A855F7, #F59E0B, #6B7280`
  - TypeScript compiles with no new errors
  </done>
</task>

<task type="auto">
  <name>Task 3: Rewrite InsightSubNav active-section detection with scroll-position tracking</name>
  <files>src/app/insight/insight-sub-nav.tsx</files>
  <action>
  The current IntersectionObserver approach has three bugs causing "active link stays stuck on Top Issues":

  1. Sections #summary / #detail / #recommendations don't exist at mount — they only render after `current` is truthy in InsightClient. The observer's `SECTIONS.forEach` loop calls `document.getElementById(id)` which returns null for those 3 IDs on initial mount, so they're never observed.
  2. `rootMargin: "-80px 0px -55% 0px"` shrinks the viewport so aggressively that at the top of the page only `#top-issues` intersects, and when scrolling past it, sometimes ZERO sections intersect briefly, leaving `active` stuck on the last intersecting value (which was "top-issues").
  3. The "topmost in DOM order" pick assumes DOM order matches scroll order — fine here, but fragile.

  **Replace the implementation with a scroll-position-based approach** that:
  - Re-queries section elements on every scroll tick (so late-rendered sections are picked up automatically)
  - Picks the section whose top is closest to (but not past) the fixed nav offset of 80px
  - Falls back to "Top Issues" only when the user is above all section tops

  Full replacement of the useEffect + inner logic (keep SECTIONS const, component signature, JSX render block — only the effect + state logic changes):

  ```tsx
  useEffect(() => {
    const OFFSET = 80; // sticky nav height from scrollMarginTop

    function computeActive() {
      // Query fresh each tick — analysis sections mount later than #top-issues
      const positions = SECTIONS.map(({ id }) => {
        const el = document.getElementById(id);
        if (!el) return null;
        return { id, top: el.getBoundingClientRect().top };
      }).filter((x): x is { id: string; top: number } => x !== null);

      if (positions.length === 0) return;

      // Find the last section whose top is <= OFFSET (i.e., has scrolled past the nav).
      // If none have scrolled past, the first section is active.
      let current = positions[0].id;
      for (const p of positions) {
        if (p.top - OFFSET <= 1) current = p.id;
        else break;
      }
      setActive((prev) => (prev === current ? prev : current));
    }

    // Throttle via rAF
    let rafId: number | null = null;
    function onScroll() {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        computeActive();
      });
    }

    computeActive(); // initial
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);
  ```

  Remove the `intersecting` useRef — no longer needed. Keep everything else (SECTIONS const, active useState, JSX return) unchanged. The <nav> element keeps `sticky top-0 z-10 bg-background border-b border-border`.

  WHY scroll-position over IntersectionObserver: IO is the right tool when elements exist at observer-setup time. Here the analysis sections mount asynchronously, and re-wiring an IO on mutations is more code than just recomputing positions on scroll. At 60fps via rAF the cost is a handful of getBoundingClientRect calls per tick — negligible for 4 elements.

  Behavior to verify:
  - Load /insight with NO snapshot generated → only "Top Issues" section exists → active stays on "Top Issues" at any scroll position (only section present). Correct.
  - Generate a snapshot so all 4 sections render → scroll down slowly → active link updates as each section's top passes the 80px offset → reaches "产品建议" when the recommendations section top is at or above 80px.
  - Scroll back up → active link updates backward through the sections correctly.
  - Click a sub-nav link → browser scrolls to section (scrollMarginTop: 80px already handles the anchor offset) → active updates to that section after the scroll settles.
  </action>
  <verify>
    <automated>npx tsc --noEmit</automated>
  </verify>
  <done>
  - `intersecting` useRef removed
  - IntersectionObserver removed; replaced with scroll + resize listeners driven by requestAnimationFrame
  - `computeActive` re-queries `document.getElementById` on every tick (tolerates late-mounted sections)
  - Active-selection logic: last section whose `top - 80 <= 1` wins, fallback to first section
  - JSX render block unchanged (same `<nav>` layout, same active styling: `text-[#FF6600] border-b-2 border-[#FF6600] font-medium`)
  - TypeScript compiles with no new errors
  </done>
</task>

<task type="checkpoint:human-verify" gate="blocking">
  <what-built>
  Four UI fixes landed across 3 files:
  1. `src/components/site-nav.tsx` — brand is a two-tone logo (Robotaxi bold #FF6600 + 反馈管理 gray-700), still links to `/`; active route highlighted in #FF6600 via usePathname.
  2. `src/app/dashboard/distribution-charts.tsx` — bar charts (按问题分类, 按路线, 按时段) use a 10-shade orange gradient (darkest at rank #1); donut chart (按城市) uses 6 distinct hues (orange/blue/green/purple/amber/gray).
  3. `src/app/insight/insight-sub-nav.tsx` — IntersectionObserver replaced with scroll-position-based tracking that re-queries elements per tick (handles late-mounted analysis sections).
  </what-built>
  <how-to-verify>
  Start dev server: `npm run dev` → open http://localhost:3000

  **Fix 1 — Site nav logo + active link:**
  1. On `/` (Dashboard): brand shows "Robotaxi" in bold orange + "· 反馈管理" in dark gray. "Dashboard" link is orange (#FF6600), others are muted gray.
  2. Click the brand "Robotaxi · 反馈管理" → should navigate to `/` (stays on dashboard).
  3. Navigate to `/feedback` → "反馈列表" link becomes orange, Dashboard becomes muted.
  4. Navigate to `/insight` → "AI 洞察" link becomes orange.

  **Fix 2 — Dashboard chart colors (visit /):**
  5. "按问题分类" bar chart: top bar is the darkest orange, bars progressively lighten going down. No gray bars.
  6. "按路线 (Top 10)" bar chart: same gradient, darkest → lightest top to bottom.
  7. "按时段" vertical bar chart: 4 bars in descending darkness (still all orange shades).
  8. "按城市" donut: slices are clearly distinguishable — orange, blue, green, amber/etc., NOT 4 shades of orange.

  **Fix 3 — /insight scroll tracking:**
  9. Visit `/insight`. If no snapshot exists, click "生成分析" (waits ~30s) OR select an existing snapshot.
  10. Once all 4 sections are rendered, slowly scroll down the page.
  11. Verify the sub-nav active link (orange underline) updates as each section scrolls under the sub-nav bar: Top Issues → 整体摘要 → 问题详情 → 产品建议.
  12. Scroll back up → active link updates in reverse correctly.
  13. Click each sub-nav link directly → page scrolls to section, active link updates to the clicked section.

  If all 13 checks pass, this plan is done.
  </how-to-verify>
  <resume-signal>Type "approved" or describe any remaining issues</resume-signal>
</task>

</tasks>

<verification>
Gate: All three files compile with `npx tsc --noEmit` and lint clean with `npx next lint`. Human-verify checkpoint confirms all 13 behavioral checks.
</verification>

<success_criteria>
- Brand "Robotaxi · 反馈管理" is a visually branded logo link that navigates to `/`
- Active route's nav link shows in #FF6600 on every page (/, /feedback, /insight)
- Bar charts render an orange gradient; donut renders 6 distinguishable colors
- /insight sub-nav active link correctly tracks scroll position across all 4 sections
- TypeScript + ESLint pass on all modified files
</success_criteria>

<output>
After completion, create `.planning/quick/260417-tvd-4-ui-fixes-nav-active-link-highlight-log/260417-tvd-SUMMARY.md` recording:
- Files changed with line counts
- Before/after of color palettes chosen
- Whether the scroll-position approach needed any tuning (offset tweaks, etc.)
- Any visual judgments made during human-verify (palette adjustments, etc.)
</output>
