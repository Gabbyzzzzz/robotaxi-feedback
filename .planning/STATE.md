---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: milestone
status: verifying
stopped_at: Completed 04-03-PLAN.md — all tasks done, human-verify approved 2026-04-17
last_updated: "2026-04-17T13:20:41.521Z"
last_activity: 2026-04-17
progress:
  total_phases: 4
  completed_phases: 4
  total_plans: 13
  completed_plans: 13
  percent: 0
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-04-17)

**Core value:** AI-powered feedback triage that tells ops and PMs exactly which Robotaxi system problems to fix next — without manual review of individual feedback entries.
**Current focus:** Phase 04 — ai-insight-deployment

## Current Position

Phase: 04
Plan: Not started
Status: Phase complete — ready for verification
Last activity: 2026-04-17 - Completed quick task 260417-tvd: 4 UI fixes nav + charts + insight sub-nav

Progress: [░░░░░░░░░░] 0%

## Performance Metrics

**Velocity:**

- Total plans completed: 0
- Average duration: —
- Total execution time: —

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| - | - | - | - |

**Recent Trend:**

- Last 5 plans: none yet
- Trend: —

*Updated after each plan completion*
| Phase 01-foundation-seed-data P01 | 10min | 3 tasks | 37 files |
| Phase 01-foundation-seed-data P02 | 6min | 2 tasks | 5 files |
| Phase 01-foundation-seed-data P03 | 3min | 2 tasks | 5 files |
| Phase 01-foundation-seed-data P05 | 18min | 2 tasks tasks | 7 files files |
| Phase 02-feedback-list P01 | 4min | 2 tasks | 5 files |
| Phase 02-feedback-list P02 | 10min | 2 tasks | 9 files |
| Phase 03-dashboard-impact-score P01 | 3min | 3 tasks | 10 files |
| Phase 03-dashboard-impact-score P02 | 2min | 3 tasks | 7 files |
| Phase 03-dashboard-impact-score P03-02 | 30min | 4 tasks | 7 files |
| Phase 04-ai-insight-deployment P01 | 4min | 3 tasks | 5 files |
| Phase 04-ai-insight-deployment P02 | 5min | 3 tasks | 12 files |
| Phase 04-ai-insight-deployment P03 | 25min | 3 tasks | 2 files |

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- Init: Three-layer data model (Feedback / AIEnrichment / InsightSnapshot) — separates immutable raw data from recomputable tags and on-demand insights
- Init: Offline AI classification (batch only, not real-time) — controls cost and avoids per-request latency
- Init: Impact Score = frequency × severity_weight × negative_ratio, safety=3, functional=2, experience=1
- Init: No Dashboard ↔ List filter sync in v1 — each module independently usable
- [Phase 01-foundation-seed-data]: Scaffold via create-next-app@latest into /tmp, merge into repo root to preserve CLAUDE.md and .planning/
- [Phase 01-foundation-seed-data]: All 17 shadcn/ui components installed upfront (D-02) — Phase 2-4 never stop for component installs
- [Phase 01-foundation-seed-data]: .env.example committed with placeholders; .env.local gitignored via explicit patterns (not .env* wildcard)
- [Phase 01-foundation-seed-data]: Prisma 7 config-based datasource via prisma.config.ts (schema.prisma no longer holds URL in P7)
- [Phase 01-foundation-seed-data]: Offline migration SQL generation via "prisma migrate diff" when DATABASE_URL is a placeholder — artifact is byte-identical to "prisma migrate dev" output, applied later via "prisma migrate deploy"
- [Phase 01-foundation-seed-data]: src/types/enums.ts is the single import point for Prisma enums across app code; @prisma/client reserved for lib/db.ts only
- [Phase 01-foundation-seed-data]: src/lib/constants.ts is the single source of truth for English enum -> Chinese label; components must use getLabel() not hardcoded Chinese
- [Phase 01-foundation-seed-data]: getLabel() returns raw value on miss (fail-soft) — never throws, never undefined; UI survives future DB enum additions
- [Phase 01-foundation-seed-data]: Vitest (not Jest) as test runner — ESM-native, zero Next.js integration friction; src/**/*.test.ts pattern
- [Phase 01-foundation-seed-data]: SEVERITY_WEIGHTS encodes Impact Score formula as data (critical=3, high=3, medium=2, low=1) — no magic numbers in Insight code
- [Phase 01-foundation-seed-data]: Use @prisma/adapter-pg (not adapter-neon serverless HTTP) — seed script runs as Node; Vercel Next.js API routes also run Node; pg pool is correct both places
- [Phase 01-foundation-seed-data]: Idempotent seed via deleteMany + createMany in a single $transaction (not upsert) — simpler semantics for 150 rows, cheap deletion
- [Phase 01-foundation-seed-data]: uuid v5 with hardcoded NAMESPACE keyed on slotId — locks slot→DB-id mapping across reseeds so reruns never trigger duplicate-key errors
- [Phase 01-foundation-seed-data]: modelVersion='seed-deterministic-v1' for Phase 1 synthetic AIEnrichment rows — Phase 4 real AI batch will overwrite; version string makes pre/post-AI data trivially distinguishable
- [Phase 01-foundation-seed-data]: Belt-and-suspenders §4.8 guards in buildEnrichment — Plan 04 already enforces; helper re-asserts at row-build time to catch tampered fixtures
- [Phase 02-feedback-list]: Badge palette migrated from emerald/slate/rose/amber to green/gray/red/yellow/orange per D-14/D-15 spec
- [Phase 02-feedback-list]: GET /api/feedback uses prisma transaction for count+rows in single DB round-trip; invalid filter params silently ignored, never 5xx
- [Phase 02-feedback-list]: Shared types in src/types/feedback.ts free of runtime Prisma imports for client-side bundle safety
- [Phase 02-feedback-list]: base-ui Select onValueChange passes null — null-guard required in all single-select handlers
- [Phase 02-feedback-list]: base-ui PopoverTrigger has no asChild prop — style trigger with className directly
- [Phase 02-feedback-list]: URL serialization omits defaults to keep URLs clean; buildQueryString always explicit for API debugging
- [Phase 03-dashboard-impact-score]: CATEGORY_GROUP_WEIGHTS separate from SEVERITY_WEIGHTS: group-keyed (safety/functional/experience) vs per-row severity (critical/high/medium/low)
- [Phase 03-dashboard-impact-score]: 90-day trend uses JS-side bucketing over prisma.feedback.findMany — avoids $queryRaw and Neon pooler SQL mode constraints; trivially cheap at 150 rows
- [Phase 03-dashboard-impact-score]: ComposedChart for trend: only Recharts type supporting Bar+Line dual-Y-axes in single component
- [Phase 03-dashboard-impact-score]: Vertical BarChart for distributions: horizontal label axis shows full Chinese names without truncation
- [Phase 03-dashboard-impact-score]: ComposedChart for trend: only Recharts chart type supporting Bar + Line on dual Y-axes in a single component
- [Phase 03-dashboard-impact-score]: Vertical BarChart for distributions: horizontal label axis shows full Chinese category names without truncation
- [Phase 04-ai-insight-deployment]: MODEL_VERSION='claude-sonnet-4-6-v1' distinguishes real AI classifications from Phase 1 seed synthetic data
- [Phase 04-ai-insight-deployment]: vi.hoisted() required in Vitest to hoist mock factories before class field initializers execute
- [Phase 04-ai-insight-deployment]: JSON.stringify for summary/suggestions in InsightSnapshot Text columns; JSON.parse on read — avoids schema change, matches existing @db.Text fields
- [Phase 04-ai-insight-deployment]: LATEST_VALUE sentinel in SnapshotSelect maps to null parent state — avoids string/null confusion in shadcn Select value
- [Phase 04-ai-insight-deployment]: Remove ANTHROPIC_MODEL from Vercel Production env; use hardcoded fallback in ai.ts to avoid CLI newline/capitalization contamination
- [Phase 04-ai-insight-deployment]: Document Vercel Hobby plan AI timeout as known limitation; Workaround is upgrade to Pro plan — maxDuration=60 already declared correctly in route files

### Pending Todos

None yet.

### Quick Tasks Completed

| # | Description | Date | Commit | Directory |
|---|-------------|------|--------|-----------|
| 260417-tvd | 4 UI fixes: nav active link highlight + logo style, dashboard gradient bar charts + donut colors, insight sub-nav scroll tracking | 2026-04-17 | 24cdaa3 | [260417-tvd-4-ui-fixes-nav-active-link-highlight-log](.planning/quick/260417-tvd-4-ui-fixes-nav-active-link-highlight-log/) |

### Blockers/Concerns

yet.

- Plan 05 (seed script) needs real DATABASE_URL in .env.local + running 'npx prisma migrate deploy' to create Neon tables. Plan 02 migration SQL is ready at prisma/migrations/20260417032802_init/migration.sql.
- Plan 01-04 Task 2 blocked: ANTHROPIC_API_KEY placeholder in .env.local. Set real key, then run npm run seed:texts to generate prisma/fixtures/distribution-plan.json and feedback-texts.json.

## Session Continuity

Last session: 2026-04-17T11:46:30.635Z
Stopped at: Completed 04-03-PLAN.md — all tasks done, human-verify approved 2026-04-17
Resume file: None
