# Robotaxi 乘客反馈管理平台

## What This Is

An internal analytics tool for DiDi Autonomous Driving ops, management, and PM teams. It ingests raw passenger feedback from multiple channels, uses AI to classify and enrich each entry offline, then surfaces actionable issue lists with impact scores and product recommendations. The core job: turn 1,000 raw reviews into a prioritized "fix this first" list.

## Core Value

AI-powered feedback triage that tells ops and PMs exactly which Robotaxi system problems to fix next — without manual review of individual feedback entries.

## Requirements

### Validated

- [x] Prisma schema for Feedback, AIEnrichment, InsightSnapshot tables — *Validated in Phase 01: foundation-seed-data*
- [x] PostgreSQL (Neon) connection via Prisma — *Validated in Phase 01: foundation-seed-data*
- [x] Seed script generating 150 realistic Robotaxi feedback entries across 4 cities, 4 channels, with correct score distribution — *Validated in Phase 01: foundation-seed-data*
- [x] Offline AI classification batch: issue_type, sentiment, severity, vehicle_area tags stored in AIEnrichment — *Validated in Phase 01: foundation-seed-data*
- [x] English-to-Chinese label mapping via constants.ts (no hardcoded Chinese in components) — *Validated in Phase 01: foundation-seed-data*
- [x] Feedback List page: paginated list with multi-dimension filtering (score, time, city, route, issue type, severity, channel) — *Validated in Phase 02: feedback-list*
- [x] Feedback detail drawer: full text + AI enrichment tags inline — *Validated in Phase 02: feedback-list*
- [x] Impact Score formula: frequency × severity_weight × negative_ratio (safety=3, functional=2, experience=1) — *Validated in Phase 03: dashboard-impact-score*
- [x] Dashboard page: metric cards (total, avg score, positive/negative rate), trend chart, distribution charts, Top Issues preview — *Validated in Phase 03: dashboard-impact-score*

### Active

- [ ] Prisma schema for Feedback, AIEnrichment, InsightSnapshot tables
- [ ] PostgreSQL (Neon) connection via Prisma
- [ ] Seed script generating 150 realistic Robotaxi feedback entries across 4 cities, 4 channels, with correct score distribution
- [ ] Offline AI classification batch: issue_type, sentiment, severity, vehicle_area tags stored in AIEnrichment
- [ ] Feedback List page: paginated list with multi-dimension filtering (score, time, city, route, issue type, severity, channel)
- [ ] Feedback detail drawer: full text + AI enrichment tags inline
- [ ] Dashboard page: metric cards (total, avg score, positive/negative rate), trend chart, distribution charts, Top Issues preview
- [ ] AI Insight page: Top Issues ranked by Impact Score, per-issue AI summary + typical quotes
- [ ] On-demand AI summary generation over current filtered feedback set
- [ ] Product suggestions generated alongside summary (same Claude call)
- [ ] InsightSnapshot persistence: each generation saves a timestamped snapshot; history viewable
- [ ] Impact Score formula: frequency × severity_weight × negative_ratio (safety=3, functional=2, experience=1)
- [ ] English-to-Chinese label mapping via constants.ts (no hardcoded Chinese in components)
- [ ] Deployed to Vercel with Neon DB connection

### Out of Scope

- User authentication / permissions — internal tool, open access
- Feedback reply / ticket routing — analysis platform, not a ticketing system (status field reserved for future)
- Dashboard ↔ List filter sync — each module independent for v1 complexity control
- Real-time AI classification (on request) — offline batch only; avoids latency and cost
- Multi-channel API ingestion (scraping social media, gov platform integration) — channel is a simulated field
- Regulatory compliance reporting to government — out of scope for analytics tool

## Context

- **Domain**: Robotaxi feedback differs from ride-hailing — complaints target the system (algorithms, fault response), not humans. Six issue domains: pickup experience, ride smoothness, route planning, system faults, cabin environment, trust & safety.
- **Architecture**: Three-layer separation — Feedback (immutable raw data) → AIEnrichment (recomputable AI tags) → InsightSnapshot (on-demand decision layer). Separation enables re-classification when model upgrades without touching raw records.
- **AI pipeline**: Classification runs offline as a batch job on seed data. Summary + suggestions run on-demand in a single Claude call. All AI calls encapsulated in `src/lib/ai.ts`.
- **Safety weighting**: Safety-class issues (system faults, SOS non-response) carry 3× weight in Impact Score — Robotaxi trust collapse has outsized repair cost.
- **Stack decided**: Next.js 15 App Router + TypeScript, Tailwind CSS + shadcn/ui, Prisma ORM, PostgreSQL via Neon serverless, Recharts, Claude API (claude-sonnet-4-6), deploy to Vercel.

## Constraints

- **Tech Stack**: Next.js 15 + Prisma + Neon + Claude API — already decided, not up for re-evaluation
- **AI Cost**: No real-time classification per request — batch offline only to control API cost
- **Scope**: No auth, no ticketing, no real-time multi-channel ingestion — internal demo tool with clean boundaries
- **Data**: 150 simulated feedback entries covering 4 cities, 4 channels, realistic score distribution (5:25%, 4:20%, 3:25%, 2:18%, 1:12%)
- **Language**: Chinese UI labels via constants mapping; English variable names, DB fields, API params; Chinese comments

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Three-layer data model (Feedback / AIEnrichment / InsightSnapshot) | Different lifecycles: raw data is immutable; AI tags can be re-run; insights are dynamic | — Pending |
| Offline AI classification (not real-time) | 100 entries would take 30s+ real-time; batch allows SQL aggregation on tags | — Pending |
| Impact Score = frequency × severity_weight × negative_ratio | Frequency alone misleads: "AC too cold" >> "system fault stopped car" by count but wrong priority | — Pending |
| Safety class weight = 3× (vs functional=2, experience=1) | Robotaxi trust erosion has outsized compounding cost | — Pending |
| No Dashboard↔List filter sync in v1 | Reduces frontend complexity; each module independently usable | — Pending |
| status field reserved but no UI | Future extension path to ticket workflow without schema migration | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd:transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-04-17 after Phase 03: dashboard-impact-score complete*
