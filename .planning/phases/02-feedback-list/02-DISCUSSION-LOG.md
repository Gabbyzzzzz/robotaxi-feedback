# Phase 2: Feedback List - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-17
**Phase:** 02-feedback-list
**Areas discussed:** Filter panel layout, Feedback row design, Detail drawer structure, Filter state & URL

---

## Filter Panel Layout

| Option | Description | Selected |
|--------|-------------|----------|
| Left sidebar (always visible) | Fixed left panel, filters stay in view while scrolling | |
| Horizontal top bar | Row of dropdowns above the list, active filters as removable tags | ✓ |
| Collapsible panel (toggle) | Hidden by default, click to reveal | |

**User's choice:** Horizontal top bar

| Option | Description | Selected |
|--------|-------------|----------|
| Immediate (on change) | Each selection triggers a fetch instantly | ✓ |
| Manual apply | Click Apply after selecting multiple filters | |
| You decide | Claude decides | |

**User's choice:** Immediate on change

| Option | Description | Selected |
|--------|-------------|----------|
| Two date inputs (from/to) | Simple text inputs | |
| Calendar picker | Popover + Calendar component | ✓ |

**User's choice:** Calendar picker

---

## Feedback Row Design

| Option | Description | Selected |
|--------|-------------|----------|
| Table row (compact) | Dense rows, Table component, more entries visible | ✓ |
| Card per entry | Each feedback as a Card with more visual space | |
| Hybrid: card in list | Borderless card rows, no table grid | |

**User's choice:** Table row (compact)

| Option | Description | Selected |
|--------|-------------|----------|
| Star icons (★★★☆☆) | Visual star icons filled/empty | |
| Number badge | Colored badge showing number (e.g. 3★) | ✓ |
| You decide | Claude decides | |

**User's choice:** Number badge

| Option | Description | Selected |
|--------|-------------|----------|
| 1 line (truncated) | Single line with ellipsis | |
| 2 lines | Two lines before truncation | ✓ |
| 3 lines | More text, taller rows | |

**User's choice:** 2 lines

---

## Detail Drawer Structure

| Option | Description | Selected |
|--------|-------------|----------|
| Sheet (right side panel) | Slides in from right, ~40% width, list stays visible | ✓ |
| Drawer (bottom panel) | Slides up from bottom | |
| Dialog (modal center) | Full modal overlay | |

**User's choice:** Sheet (right side panel)

| Option | Description | Selected |
|--------|-------------|----------|
| Flat vertical scroll | All sections stacked, no tabs | ✓ |
| Two tabs: Content / AI Tags | Tab 1 text, Tab 2 AI tags | |
| Two-column layout | Text left, tags right | |

**User's choice:** Flat vertical scroll

---

## Filter State & URL

| Option | Description | Selected |
|--------|-------------|----------|
| URL search params | Filters in URL, shareable, back button works | ✓ |
| Client-side state (useState) | React state only, no URL changes | |
| You decide | Claude decides | |

**User's choice:** URL search params

| Option | Description | Selected |
|--------|-------------|----------|
| Server component reads searchParams | Prisma fetch in server component | |
| Client-side fetch via API route | React calls /api/feedback on filter change | ✓ |
| You decide | Claude decides | |

**User's choice:** Client-side fetch via API route

---

## Claude's Discretion

- Pagination control style
- Exact column widths
- Skeleton loading layout
- API route response shape
- Debounce strategy for filter changes

## Additional Context (provided by user)

User provided brand specification mid-discussion:
- Primary accent: DiDi Orange `#FF6600`
- Base: white background, gray borders, dark text — clean professional internal tool
- Severity badges: red (critical) / orange (high) / yellow (medium) / gray (low)
- Sentiment badges: green (positive) / gray (neutral) / red (negative)
- `SEVERITY_BADGE_CLASS` and `SENTIMENT_BADGE_CLASS` in `constants.ts` must be updated to match

## Deferred Ideas

None.
