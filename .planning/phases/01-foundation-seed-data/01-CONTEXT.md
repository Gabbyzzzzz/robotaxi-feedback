# Phase 1: Foundation & Seed Data - Context

**Gathered:** 2026-04-17
**Status:** Ready for planning

<domain>
## Phase Boundary

Scaffold the Next.js 15 project, define Prisma schema for all three tables (Feedback, AIEnrichment, InsightSnapshot), connect to Neon PostgreSQL, generate 150 realistic AI-tagged Robotaxi feedback seed entries, and define the English-to-Chinese label constants map.

No UI pages are delivered in this phase. The deliverable is a working database connection with seeded data and a constants file that all future phases can import.

</domain>

<decisions>
## Implementation Decisions

### Next.js Scaffolding
- **D-01:** Initialize with `npx create-next-app@latest` using TypeScript, Tailwind CSS, App Router, ESLint, `src/` directory layout. No Turbopack.
- **D-02:** Install shadcn/ui full anticipated component set upfront (Button, Badge, Card, Drawer, Table, Select, Input, Sheet, Dialog, Tabs, and any other components likely needed across Phases 2-4). Do not install incrementally across phases.

### Prisma Schema
- **D-03:** Use native Prisma enum types for all enum fields (category, sentiment, severity, feedback_source, time_of_day, weather, status). Creates ENUM types in Postgres. Neon supports this fully.
- **D-04:** Schema fields follow DATA-SCHEMA.md exactly (§2.1 Feedback, §2.2 AIEnrichment, §2.3 InsightSnapshot). No simplifications.

### Seed Data — Feedback Text Generation
- **D-05:** Call Claude API (claude-sonnet-4-6) during seeding to generate realistic Chinese feedback texts, as specified in DATA-SCHEMA.md §4.9.
- **D-06:** Split generation into multiple smaller API calls (batches of ~25-30 entries each) rather than one single 150-entry call. More resilient to token limits, easier to inspect partial output.
- **D-07:** Save generated texts to `prisma/fixtures/feedback-texts.json` after first generation. Subsequent seed runs load from file instead of re-calling the API. Ensures reproducibility and avoids repeated cost.

### Seed Data — AIEnrichment Records
- **D-08:** Populate AIEnrichment records using a deterministic algorithm derived from seed metadata (rating, category, channel, time_of_day, weather, is_first_ride). Do NOT call Claude API for enrichment in Phase 1 — that is Phase 4's job.
- **D-09:** Cross-distribution rules from DATA-SCHEMA.md §4.8 are strictly enforced (100%, not probabilistically):
  - `system_issue` category → severity always `high` or `critical`
  - `gov_complaint` channel → sentiment always `negative`
  - `trust_safety` category + `is_first_ride=true` → higher proportion of negative sentiment
  - `rainy`/`foggy` weather → `driving_comfort` issues map to `high` severity
  - `positive_general` category → rating always 4 or 5
  - Low ratings (1-2) → `negative` sentiment; high ratings (4-5) → `positive`; 3 → `neutral`

### Claude's Discretion
- Exact batch size per API call (within the ~25-30 range)
- Specific prompt structure for text generation (must follow §4.9 style guidelines)
- `issue_tags` values (the multi-label free-form tags on AIEnrichment) — realistic variations within each category
- `confidence` and `model_version` values in seed AIEnrichment records
- shadcn/ui exact component list (install all that are likely needed across all 4 phases)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Schema & Data Design
- `docs/DATA-SCHEMA.md` — Complete field definitions for all 3 tables, enum values, distribution rules (§4.3-4.8), seed text style requirements (§4.9), ER relationships (§5)

### Business Context
- `docs/BUSINESS-UNDERSTANDING.md` — Six issue domains that map to AIEnrichment `category` values; Robotaxi-specific complaint patterns

### Requirements
- `.planning/REQUIREMENTS.md` §Infrastructure — INFRA-01 through INFRA-05 define the acceptance criteria for this phase

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- None yet — codebase is empty. Phase 1 creates the foundation.

### Established Patterns
- None yet — Phase 1 establishes all patterns (folder structure, naming conventions, schema style) that later phases will follow.

### Integration Points
- `src/lib/constants.ts` — Created in this phase; imported by all subsequent phases for Chinese label mapping
- `src/lib/ai.ts` — Stub or initial version created in this phase; expanded in Phase 4
- `prisma/seed.ts` — Entry point for all seeding logic
- `prisma/fixtures/` — Directory for generated fixtures (feedback-texts.json)

</code_context>

<specifics>
## Specific Ideas

- DATA-SCHEMA.md §4.9 explicitly states "模拟数据使用 AI（Claude API）批量生成" — this is the intended approach and should be followed
- Feedback texts must cover the edge cases listed in §4.9: bad weather, emergency events, passengers with children/elderly, construction detours
- The seed script should be runnable standalone (`npx prisma db seed`) and idempotent (safe to run multiple times)

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 01-foundation-seed-data*
*Context gathered: 2026-04-17*
