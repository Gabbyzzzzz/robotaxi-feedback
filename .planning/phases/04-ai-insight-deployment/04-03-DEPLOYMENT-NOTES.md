# Phase 4 Deployment Notes

**Deployed:** 2026-04-17
**Production URL:** https://robotaxi-feedback-ten.vercel.app
**Deployment IDs:**
- First deploy: `dpl_5H94zhtQFswPeceQPTyM73mttAgp`
- Second deploy (env var fix): `dpl_EZCR6xn7fcZivVrUeE2P4cce8aLt`
- Third deploy (remove ANTHROPIC_MODEL, use hardcoded fallback): `dpl_HaeuVw19n4NnfQDM6f9tJjJKw2Wp`
**Neon branch:** main (pooled host: `ep-*-pooler.*.aws.neon.tech`, DATABASE_URL set in Vercel dashboard)
**Model:** claude-sonnet-4-6

## Environment Variables (Vercel)

| Name | Environments | Source |
|------|--------------|--------|
| `DATABASE_URL` | Production, Preview, Development | Neon pooled URL |
| `ANTHROPIC_API_KEY` | Production, Preview | Anthropic console |
| `ANTHROPIC_MODEL` | Development only | Set to `claude-sonnet-4-6`; removed from Production (uses hardcoded fallback in ai.ts) |

**Note on ANTHROPIC_MODEL:** The initial env var was set with capital `C` (`Claude-sonnet-4-6`) via Vercel Dashboard, causing a 404 "model not found" error. The env var was re-added via `vercel env add` which appended a newline character, still causing the error. Final fix: remove the env var from production entirely so the hardcoded fallback `"claude-sonnet-4-6"` in `src/lib/ai.ts` is used (no whitespace/newline issues).

## Function Duration Overrides

| Route | maxDuration | Reason |
|-------|-------------|--------|
| `/api/admin/classify` | 60s | Batch classification (up to 150 rows × ~8 batches × 3-5s each) |
| `/api/insight/generate` | 60s | Single-shot Claude call (~20-40s) |
| Others | default | Sub-second Prisma queries |

**IMPORTANT — Vercel Plan Constraint:** `maxDuration = 60` requires Vercel Pro plan. On Hobby plan, functions are capped at 10 seconds. Both `/api/admin/classify` and `/api/insight/generate` exceed 10s and will timeout on Hobby tier. See "Known Issues" section.

## Smoke-Test Results

| Test | Expected | Actual | Status |
|------|----------|--------|--------|
| GET / | 200 + Dashboard renders | 200 | PASS |
| GET /feedback | 200 + list renders | 200 | PASS |
| GET /insight | 200 + Top Issues renders | 200 | PASS |
| GET /api/feedback?limit=3 | 200 + 3 rows of real data | 200 + 150 rows in DB | PASS |
| GET /api/dashboard/metrics | 200 + real metrics | 200 `{"totalCount":150,"avgRating":3.3}` | PASS |
| GET /api/insight/top-issues | 200 + 5 issues with impact scores | 200 + 5 issues, top: system_issue score=36 | PASS |
| POST /api/admin/classify | 200 {processed:N} < 60s | FUNCTION_INVOCATION_TIMEOUT (Hobby plan 10s limit) | BLOCKED |
| POST /api/insight/generate | 200 {snapshotId} < 60s | FUNCTION_INVOCATION_TIMEOUT (Hobby plan 10s limit) | BLOCKED |
| GET /api/insight/snapshots | 200 {items:[...]} after generate | 200 `{"items":[]}` (no snapshots due to generate timeout) | BLOCKED |

**Data confirmation:** 150 feedback rows in production DB with enrichment data (mix of `seed-deterministic-v1` and some `claude-sonnet-4-6-v1` rows from prior classify run). All non-AI endpoints return real data.

## Known Issues / Caveats

### Vercel Hobby Plan — AI Endpoint Timeouts

Both AI-calling endpoints (`/api/admin/classify` and `/api/insight/generate`) timeout with `FUNCTION_INVOCATION_TIMEOUT` on Vercel Hobby plan:

- **Cause:** Vercel Hobby tier caps function execution at 10 seconds. Our routes declare `maxDuration = 60` (which Vercel ignores on Hobby).
- **Impact:** Classify endpoint cannot re-classify all 150 rows from cloud; Insight generation via UI button will timeout and show error toast.
- **Workaround 1 (preferred):** Upgrade to Vercel Pro plan — `maxDuration = 60` will be honored.
- **Workaround 2:** Run `npm run classify` locally against the production DATABASE_URL to classify rows server-side, then insights can be generated from the seed enrichment data... but `insight/generate` also needs >10s for a single Claude call.
- **Workaround 3 (code change):** Reduce `classifyMissing` batchSize to 2-3 rows per Claude call so each batch finishes in <2s, and emit a streaming response from `insight/generate`. These are architectural changes requiring a plan.

### DB Enrichment State

The production Neon DB has 150 feedback rows. The `AIEnrichment` table has data for all 150 rows: most have `modelVersion='seed-deterministic-v1'` (Phase 1 synthetic), a few have `modelVersion='claude-sonnet-4-6-v1'` (from a prior local classify run). The Top Issues display and all dashboard charts use this enrichment data correctly.

## Plan Status Post-Deploy

- DEPL-01: Partial — Pages deploy and DB-driven features work in production. AI endpoint execution is blocked by Vercel Hobby 10s function limit. Requires Pro plan upgrade or architectural streaming refactor to fully complete.
