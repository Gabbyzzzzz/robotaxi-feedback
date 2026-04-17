# Roadmap: Robotaxi 乘客反馈管理平台

## Overview

From empty repo to a deployed internal AI triage tool in four phases. Phase 1 lays the data foundation (schema, Neon DB, 150 simulated feedback entries with enrichment tags, i18n constants). Phase 2 delivers the Feedback List experience — ops can search, filter, and inspect every entry. Phase 3 adds the Dashboard with metric cards, trend/distribution charts, and a Top Issues preview powered by the Impact Score formula. Phase 4 completes the loop with the batch AI classification pipeline, the on-demand Insight page (Top Issues + AI summary + product suggestions + snapshot history), and Vercel deployment.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

- [ ] **Phase 1: Foundation & Seed Data** - Prisma schema, Neon connection, 150-entry seed with enrichment, i18n constants
- [ ] **Phase 2: Feedback List** - Paginated list with multi-dim filtering, sorting, and detail drawer
- [x] **Phase 3: Dashboard & Impact Score** - Metric cards, trend/distribution charts, Top Issues preview (completed 2026-04-17)
- [x] **Phase 4: AI Insight & Deployment** - Batch classification pipeline, Insight page with snapshots, Vercel ship (completed 2026-04-17)

## Phase Details

### Phase 1: Foundation & Seed Data
**Goal**: The app connects to Neon PostgreSQL via Prisma and ships with 150 realistic, AI-tagged Robotaxi feedback entries plus a complete English-to-Chinese label map.
**Depends on**: Nothing (first phase)
**Requirements**: INFRA-01, INFRA-02, INFRA-03, INFRA-04, INFRA-05
**Success Criteria** (what must be TRUE):
  1. Running `prisma migrate` creates Feedback, AIEnrichment, and InsightSnapshot tables in Neon with the fields and relations described in DATA-SCHEMA.md
  2. Running the seed script populates the database with exactly 150 Feedback rows whose ratings match the required distribution (5:25% / 4:20% / 3:25% / 2:18% / 1:12%) and whose cities and channels cover the four required values each
  3. Every seeded Feedback row has a matching AIEnrichment row with realistic issue_type, sentiment, severity, and vehicle_area values
  4. Importing from `src/lib/constants.ts` returns Chinese labels for every issue_type, severity, channel, city, and sentiment enum value used in the codebase
**Plans**: 5 plans
  - [x] 01-01-PLAN.md — Next.js 15 scaffold + Prisma/Anthropic deps + shadcn/ui + env config
  - [x] 01-02-PLAN.md — Prisma schema (3 models, 7 enums) + initial migration + generated client
  - [x] 01-03-PLAN.md — Chinese label constants + Vitest parity tests for enum coverage
  - [x] 01-04-PLAN.md — 150-slot distribution plan + batched Claude feedback-text generation
  - [x] 01-05-PLAN.md — Deterministic seed helpers + idempotent seed.ts writing Feedback + AIEnrichment

### Phase 2: Feedback List
**Goal**: An ops user can browse, filter, sort, and inspect any passenger feedback entry with its AI tags inline — end-to-end list and detail experience.
**Depends on**: Phase 1
**Requirements**: LIST-01, LIST-02, LIST-03, LIST-04, LIST-05
**Success Criteria** (what must be TRUE):
  1. Opening `/feedback` shows a paginated list (20 per page) where each row displays rating, excerpt, city, channel, timestamp, and AI tags (issue type, severity, sentiment) without requiring a click-through
  2. Applying any combination of filters (rating, date range, city, route, channel, issue type, severity) narrows the list correctly and the active filters + total count are visible above the list
  3. Clicking a row opens a detail drawer showing the full feedback text, every AI enrichment tag, and metadata (trip route, timestamp, source channel)
  4. User can reset all filters in one click and re-sort the list by time (newest/oldest) or rating (high/low)
**Plans**: 3 plans
  - [x] 02-01-PLAN.md — `/api/feedback` route + shared types + D-14/D-15 badge color update + Vitest suite
  - [x] 02-02-PLAN.md — `/feedback` page: filter bar, URL-encoded state, table, pagination, sort, active filter chips
  - [ ] 02-03-PLAN.md — Detail Sheet (every Feedback + AIEnrichment field) + persistent top nav + UAT checkpoint
**UI hint**: yes

### Phase 3: Dashboard & Impact Score
**Goal**: An ops user lands on `/` and within seconds understands feedback volume, sentiment, and which issue types are hurting the product the most.
**Depends on**: Phase 1
**Requirements**: DASH-01, DASH-02, DASH-03, DASH-04, AIEN-03
**Success Criteria** (what must be TRUE):
  1. Dashboard home shows 4 metric cards — total feedback count, average rating, positive rate (4-5 stars), negative rate (1-2 stars) — computed from the live database
  2. User can view a 90-day time-series chart of feedback volume and average rating, plus distribution charts broken down by issue type, city, route, and time-of-day
  3. User can view a Top Issues preview (top 5 by Impact Score) where Impact Score follows `frequency × severity_weight × negative_ratio` with safety=3, functional=2, experience=1
  4. Clicking the Top Issues preview navigates the user to the full AI Insight page
**Plans**: 2 plans
  - [x] 03-01-PLAN.md — CATEGORY_GROUP mapping + computeImpactScore helper + /api/dashboard/{metrics,trend,distributions,top-issues} routes
  - [x] 03-02-PLAN.md — Dashboard UI: MetricCards + TrendChart + DistributionCharts + TopIssuesPreview on / (Recharts + shadcn Card, DiDi orange accent)
**UI hint**: yes

### Phase 4: AI Insight & Deployment
**Goal**: An ops user can trigger on-demand Claude analysis that produces a ranked Top Issues report with AI summaries and product recommendations, save it as a snapshot, revisit history, and the whole app runs in production on Vercel + Neon.
**Depends on**: Phase 3
**Requirements**: AIEN-01, AIEN-02, INSG-01, INSG-02, INSG-03, INSG-04, DEPL-01
**Success Criteria** (what must be TRUE):
  1. Running the batch classification script writes issue_type, sentiment, severity, and vehicle_area into AIEnrichment for any Feedback rows missing an enrichment record, using Claude (claude-sonnet-4-6) via `src/lib/ai.ts`
  2. Opening `/insight` shows a Top Issues list ranked by Impact Score with issue type, count, impact score, and severity badge
  3. Clicking "Generate Analysis" produces (in a single Claude call) a per-top-issue summary with typical passenger quotes plus product recommendations, both displayed in the UI
  4. Each generation persists an InsightSnapshot (timestamp + top issues + impact scores + summary + suggestions) and the user can open a list of past snapshots and load any one back into view
  5. The app is reachable on a public Vercel URL, connected to Neon via environment variables, with Dashboard, Feedback List, and AI Insight pages all loading without errors
**Plans**: 3 plans
  - [x] 04-01-PLAN.md — Batch AI classification pipeline (classifyBatch + classifyMissing + `npm run classify` CLI + POST /api/admin/classify) → AIEN-01, AIEN-02
  - [x] 04-02-PLAN.md — /insight page + APIs (top-issues, generate, snapshots list+detail) with single-call Claude analysis and snapshot history → INSG-01, INSG-02, INSG-03, INSG-04
  - [x] 04-03-PLAN.md — Vercel deployment (postinstall prisma generate, env vars, maxDuration=60, prod smoke tests) → DEPL-01
**UI hint**: yes

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation & Seed Data | 5/5 | Complete | 2026-04-17 |
| 2. Feedback List | 2/3 | In Progress|  |
| 3. Dashboard & Impact Score | 2/2 | Complete   | 2026-04-17 |
| 4. AI Insight & Deployment | 3/3 | Complete   | 2026-04-17 |
