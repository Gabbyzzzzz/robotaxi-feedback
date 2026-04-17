# Phase 4: AI Insight & Deployment — Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-17
**Phase:** 04-ai-insight-deployment
**Areas discussed:** Insight page layout, AI output structure, Snapshot history UX, Batch classification trigger

---

## Insight Page Layout

| Option | Description | Selected |
|--------|-------------|----------|
| Single scrolling page | Top Issues list → Generate button → inline results → snapshot dropdown near top | ✓ |
| Two-panel layout | Left panel = Top Issues, right panel = analysis output area | |
| Sequential flow | Top Issues → Generate → full analysis page → back button | |

**User's choice:** Option 1 — Single scrolling page
**Notes:** Internal tool for PMs — one page with everything visible is the fastest to scan. No extra clicks, no panel switching. Snapshot history as a small dropdown near the top; selecting a past snapshot repopulates the whole page.

---

## AI Output Structure

| Option | Description | Selected |
|--------|-------------|----------|
| Per-issue summaries | Each top issue gets summary + quotes; grouped recommendations at bottom | |
| Holistic overview only | One narrative covering all issues, then recommendations | |
| Hybrid — overview + per-issue | 2-3 sentence overall summary, then per-issue sections, then recommendations | ✓ |

**User's choice:** Hybrid — overview + per-issue drill-down
**Notes:** PM needs both: skim the overview in 30 seconds, or drill into specific issues during sprint planning. Per-issue sections include impact score badge, AI summary, typical passenger quotes, and severity tag. Product recommendations at the bottom tagged with which issue each addresses.

---

## Snapshot History UX

| Option | Description | Selected |
|--------|-------------|----------|
| Dropdown selector | `<Select>` near top, date+time+issue count per item, default "Latest analysis" | ✓ |
| History drawer/panel | Side drawer with full snapshot list, click to load | |
| History section at bottom | Collapsible table of past snapshots at page bottom | |

**User's choice:** Option 1 — Dropdown selector
**Notes:** Dropdown item format: `"2026-04-17 14:32 · 5 issues"`. Model version not shown in dropdown — visible only in the detail view when snapshot is loaded (debugging use, not PM daily use). Rationale: PMs want quick last-week-vs-this-week comparison, not archive browsing.

---

## Batch Classification Trigger

| Option | Description | Selected |
|--------|-------------|----------|
| CLI only (`npm run classify`) | Local dev use, requires terminal access | |
| API endpoint only (`POST /api/admin/classify`) | Post-deploy use via curl/Postman | |
| Both — CLI + API endpoint | Same underlying function, two entry points | ✓ |
| Auto-run on page load | Triggers if stale — breaks "no real-time AI" constraint | |

**User's choice:** Option 3 — Both
**Notes:** CLI for local dev, API endpoint for Vercel post-deploy use. Interview demo scenario: hit the API endpoint to demonstrate classification without needing terminal access to the deployed server. Both call the same function in `src/lib/ai.ts`.

---

## Claude's Discretion

- Prompt engineering for classification and insight generation
- API route structure
- Loading/error states and skeleton UI
- Responsive layout details

## Deferred Ideas

- Dashboard ↔ Insight filter sync (out of scope per CLAUDE.md)
- Real-time classification on feedback submission (out of scope — batch only)
- Multi-period comparison view (v2 — ANLX-02)
- CSV export (v2 — ANLX-03)
