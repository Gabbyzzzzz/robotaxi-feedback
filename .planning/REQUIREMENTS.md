# Requirements: Robotaxi 乘客反馈管理平台

**Defined:** 2026-04-17
**Core Value:** AI-powered feedback triage that tells ops and PMs exactly which Robotaxi system problems to fix next — without manual review of individual feedback entries.

## v1 Requirements

### Infrastructure

- [x] **INFRA-01**: Prisma schema defines Feedback, AIEnrichment, InsightSnapshot tables with correct fields and relations
- [x] **INFRA-02**: App connects to Neon PostgreSQL via Prisma with environment variable for connection string
- [x] **INFRA-03**: Seed script generates 150 realistic Robotaxi feedback entries across 4 cities (Guangzhou, Shanghai, Beijing, Wuhan) and 4 channels with correct score distribution (5:25%, 4:20%, 3:25%, 2:18%, 1:12%)
- [x] **INFRA-04**: Seed script generates AIEnrichment records for all 150 feedback entries with realistic issue_type, sentiment, severity, vehicle_area classifications
- [x] **INFRA-05**: English-to-Chinese label mapping constants defined in `src/lib/constants.ts` covering all enum values (issue types, severity, channels, cities, sentiment)

### Feedback List

- [x] **LIST-01**: User can view paginated list of feedback entries (20 per page) with AI tags (issue type, severity, sentiment) visible inline without opening detail
- [x] **LIST-02**: User can filter feedback by rating (1-5 stars), date range, city, route, channel, issue type, and severity — filters are composable
- [ ] **LIST-03**: User can open a detail drawer showing full feedback text, all AI enrichment tags, and metadata (trip route, timestamp, source)
- [x] **LIST-04**: User can see total count and active filters displayed clearly; can reset all filters in one action
- [x] **LIST-05**: User can sort the feedback list by time (newest/oldest) and by rating (high/low)

### Dashboard

- [x] **DASH-01**: User can view 4 metric cards: total feedback count, average rating, positive rate (4-5 stars), negative rate (1-2 stars)
- [x] **DASH-02**: User can view a time-series trend chart showing feedback volume and average rating over the past 90 days
- [x] **DASH-03**: User can view distribution charts breaking down feedback by issue type, by city, by route, and by time-of-day
- [x] **DASH-04**: User can view a Top Issues preview (top 5 issues by Impact Score) linking to the full AI Insight page

### AI Enrichment

- [x] **AIEN-01**: Batch classification script processes all feedback without AIEnrichment records and writes results to AIEnrichment table (issue_type, sentiment, severity, vehicle_area)
- [x] **AIEN-02**: Classification uses Claude API (claude-sonnet-4-6) with structured output; all AI calls encapsulated in `src/lib/ai.ts`
- [x] **AIEN-03**: Impact Score computed per issue type: frequency × severity_weight × negative_ratio (safety=3, functional=2, experience=1)

### AI Insight

- [x] **INSG-01**: User can view Top Issues list ranked by Impact Score, showing issue type, count, impact score, and severity badge
- [x] **INSG-02**: User can trigger on-demand AI analysis that generates: structured summary per top issue (with typical passenger quotes) + product recommendations — both in a single Claude call
- [x] **INSG-03**: Each generated analysis is saved as an InsightSnapshot (timestamp + top issues + impact scores + summary + suggestions)
- [x] **INSG-04**: User can view history of past InsightSnapshots and load a previous one

### Deployment

- [x] **DEPL-01**: App deploys to Vercel with Neon DB connection via environment variables; all pages load without errors in production

## v2 Requirements

### Operations

- **OPS-01**: User can change feedback status (pending → reviewing → resolved → ignored) with UI interaction
- **OPS-02**: User can assign feedback items to team members
- **OPS-03**: Batch operations on filtered feedback set (bulk status change)

### Analytics

- **ANLX-01**: Dashboard ↔ Feedback List filter sync (click a chart segment → list filters to match)
- **ANLX-02**: Multi-period Insight comparison view (this week vs last week Top Issues delta)
- **ANLX-03**: Export filtered feedback to CSV

### Integrations

- **INTG-01**: Real-time multi-channel ingestion (social media monitoring, gov platform API)
- **INTG-02**: Automated re-classification when AI model version changes

## Out of Scope

| Feature | Reason |
|---------|--------|
| User authentication / login | Internal tool — open access by design |
| Feedback reply / ticketing | Analysis platform scope only; ticketing is a separate product |
| Regulatory compliance reporting | Enterprise compliance system responsibility, not analytics tool |
| Real-time AI classification per request | Offline batch only — avoids latency (30s+ for 100 items) and controls cost |
| Dashboard ↔ List filter sync | v1 complexity control; each module independently usable |
| Mobile app | Web-first internal tool |
| SOS / real-time safety alerts | Real-time monitoring is a separate system for safety officers |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| INFRA-01 | Phase 1 | Complete |
| INFRA-02 | Phase 1 | Complete |
| INFRA-03 | Phase 1 | Complete |
| INFRA-04 | Phase 1 | Complete |
| INFRA-05 | Phase 1 | Complete |
| LIST-01 | Phase 2 | Complete |
| LIST-02 | Phase 2 | Complete |
| LIST-03 | Phase 2 | Pending |
| LIST-04 | Phase 2 | Complete |
| LIST-05 | Phase 2 | Complete |
| DASH-01 | Phase 3 | Complete |
| DASH-02 | Phase 3 | Complete |
| DASH-03 | Phase 3 | Complete |
| DASH-04 | Phase 3 | Complete |
| AIEN-03 | Phase 3 | Complete |
| AIEN-01 | Phase 4 | Complete |
| AIEN-02 | Phase 4 | Complete |
| INSG-01 | Phase 4 | Complete |
| INSG-02 | Phase 4 | Complete |
| INSG-03 | Phase 4 | Complete |
| INSG-04 | Phase 4 | Complete |
| DEPL-01 | Phase 4 | Complete |

**Coverage:**
- v1 requirements: 22 total
- Mapped to phases: 22
- Unmapped: 0 ✓

**Note on AIEN-03 placement:** Moved from Phase 4 to Phase 3 because the Impact Score formula is a prerequisite for the Dashboard's Top Issues preview (DASH-04), which is the first consumer of the formula. The batch classification pipeline (AIEN-01, AIEN-02) remains in Phase 4 alongside the Insight page that surfaces those tags.

---
*Requirements defined: 2026-04-17*
*Last updated: 2026-04-17 after roadmap creation (AIEN-03 moved to Phase 3)*
