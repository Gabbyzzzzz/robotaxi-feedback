# Phase 2: Feedback List - Context

**Gathered:** 2026-04-17
**Status:** Ready for planning

<domain>
## Phase Boundary

Build `/feedback` — a paginated, filterable, sortable table of feedback entries where ops users can scan AI-tagged entries inline and drill into any row via a right-side detail sheet. No auth, no ticket routing, no real-time classification.

</domain>

<decisions>
## Implementation Decisions

### Filter Panel Layout
- **D-01:** Filters live in a **horizontal bar above the list** (always visible, not collapsible). Dropdowns for city, channel, issue type, severity; star-rating toggle buttons; date range via calendar picker.
- **D-02:** Filters apply **immediately on change** — no Apply button. Each selection triggers a fetch.
- **D-03:** Date range filter uses a **calendar picker** (Popover + Calendar components, both pre-installed).
- **D-04:** Active filters displayed as **removable tags** below the filter bar with a "清除全部" (clear all) action.

### Feedback Row Design
- **D-05:** List rendered as a **compact Table** (using the Table component). Each row: rating badge | 2-line excerpt | city | channel | date | issue type badge | severity badge | sentiment badge.
- **D-06:** Rating displayed as a **number badge** (e.g. `3★`) with color-coding by score, not star icon row. Compact in a narrow column.
- **D-07:** Feedback text excerpt: **2 lines** before truncation with ellipsis.

### Detail Sheet
- **D-08:** Clicking a row opens a **Sheet (right side panel)**, ~40% screen width. List remains visible on the left.
- **D-09:** Sheet content is **flat vertical scroll** — no tabs. Layout from top to bottom: header (rating + timestamp + city + channel), full feedback text, AI enrichment tags section (all badge fields), trip metadata (route, weather, time_of_day, is_first_ride).

### Filter State & Data Fetching
- **D-10:** Active filters encoded in **URL search params** (e.g. `?city=guangzhou&rating=1,2`). Shareable, bookmarkable, browser back button works. Next.js App Router searchParams used.
- **D-11:** Data fetched via **client-side calls to an API route** (`/api/feedback`). React component calls the route on filter change with loading state. This keeps the page interactive (Suspense-friendly) and consistent with how the detail sheet triggers too.

### Brand & Visual Style
- **D-12:** Primary accent color: **DiDi Orange `#FF6600`**. Used for active filter highlights, pagination controls, and primary action buttons.
- **D-13:** Overall tone: clean professional internal tool — white background, gray borders, dark text. Not flashy.
- **D-14:** Severity badge colors: **red** (critical) / **orange** (high) / **yellow** (medium) / **gray** (low). Update `SEVERITY_BADGE_CLASS` in `constants.ts` to match.
- **D-15:** Sentiment badge colors: **green** (positive) / **gray** (neutral) / **red** (negative). Update `SENTIMENT_BADGE_CLASS` in `constants.ts` to match.

### Claude's Discretion
- Exact column widths and responsive breakpoints
- Pagination control style (numbered pages vs prev/next arrows)
- Skeleton loading layout for the table rows
- API route response shape for `/api/feedback` (filtering + pagination params)
- Whether to debounce filter changes to reduce API calls on rapid selection

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Schema & Data
- `docs/DATA-SCHEMA.md` — Field definitions for Feedback and AIEnrichment tables; all enum values that map to filter options and badge displays
- `docs/BUSINESS-UNDERSTANDING.md` — Six issue domains (category values); Robotaxi complaint patterns that inform how AI tags should be presented

### Requirements
- `.planning/REQUIREMENTS.md` §Feedback List — LIST-01 through LIST-05 are the acceptance criteria for this phase

### Existing Code
- `src/lib/constants.ts` — All enum→Chinese label maps and badge class definitions. SEVERITY_BADGE_CLASS and SENTIMENT_BADGE_CLASS must be updated to match D-14 and D-15 before building components.
- `src/types/enums.ts` — Single import point for Prisma enums across app code

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/components/ui/table.tsx` — Table, TableHeader, TableRow, TableCell components (pre-installed via shadcn/ui)
- `src/components/ui/sheet.tsx` — Sheet component for the right-side detail panel
- `src/components/ui/badge.tsx` — Badge for issue type, severity, sentiment tags inline
- `src/components/ui/select.tsx` — Dropdown select for city, channel, issue type, severity filters
- `src/components/ui/popover.tsx` + `src/components/ui/calendar.tsx` — Date range picker
- `src/components/ui/skeleton.tsx` — Loading skeleton for table rows
- `src/components/ui/input.tsx` — Text search if needed
- `src/components/ui/separator.tsx` — Section dividers in the detail sheet
- `src/lib/constants.ts` — `getLabel()`, `CATEGORY_LABELS`, `SEVERITY_LABELS`, `SENTIMENT_LABELS`, badge class maps

### Established Patterns
- Enum values imported from `src/types/enums.ts` (not directly from `@prisma/client`)
- Chinese labels always via `getLabel(MAP, value)` — never hardcoded in components
- AI calls encapsulated in `src/lib/ai.ts` (not relevant for Phase 2, no AI calls here)
- DB access via `src/lib/db.ts` Prisma client

### Integration Points
- `src/app/feedback/` — new route directory to create
- `src/app/api/feedback/route.ts` — new API route for filtered/paginated data
- `src/app/layout.tsx` — nav link to `/feedback` should be added here

</code_context>

<specifics>
## Specific Ideas

- DiDi Orange `#FF6600` is the brand primary — use it for active filter state, focus rings on the calendar, and any call-to-action element. Don't overuse it.
- Severity and sentiment badge colors must be updated in `constants.ts` to reflect the spec (D-14, D-15) before components are built, so all consumers pick up the correct colors automatically.
- The detail Sheet should feel like a "record inspector" — dense but organized, not a pretty marketing card. Show every field from AIEnrichment so ops users can audit AI tag accuracy.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 02-feedback-list*
*Context gathered: 2026-04-17*
