---
phase: 04-ai-insight-deployment
plan: 03
subsystem: deployment
tags: [vercel, neon, deployment, production, smoke-test]
dependency_graph:
  requires: [04-01, 04-02]
  provides: [production-url, DEPL-01]
  affects: [DEPL-01]
tech_stack:
  added: [vercel-cli, postinstall-prisma-generate]
  patterns: [vercel-prod-deployment, env-var-management]
key_files:
  created:
    - .planning/phases/04-ai-insight-deployment/04-03-DEPLOYMENT-NOTES.md
  modified:
    - package.json
decisions:
  - "Remove ANTHROPIC_MODEL from Vercel Production env var to avoid newline/capitalization contamination from vercel env add CLI; use hardcoded fallback in src/lib/ai.ts instead"
  - "Document Vercel Hobby plan AI endpoint timeout as known limitation rather than patching batchSize (patching would require architectural changes incompatible with single-shot generateInsight)"
metrics:
  duration: 25min
  completed: 2026-04-17
  tasks_completed: 3
  files_changed: 2
---

# Phase 4 Plan 3: Vercel Deployment Summary

**One-liner:** Deployed Robotaxi Feedback Platform to Vercel at https://robotaxi-feedback-ten.vercel.app — all three pages and DB-driven APIs confirmed working in production; AI endpoints (classify + generate) blocked by Vercel Hobby plan 10s function timeout.

## What Was Built

Task 1 (completed in prior session, commit `ffae437`):
- Added `"postinstall": "prisma generate"` to `package.json` scripts block
- Verified `.env.example` documents all three required env vars with `-pooler` guidance
- Confirmed local `npm run build` passes without `ANTHROPIC_API_KEY`

Task 3 (this session, commit `8dc39c8`):
- Executed `npx vercel --prod` — build READY in ~46s, production URL aliased to `https://robotaxi-feedback-ten.vercel.app`
- Verified all three pages return HTTP 200
- Confirmed all non-AI API routes return real data from Neon DB (150 feedback rows, enrichment data, dashboard metrics, top-issues)
- Created `04-03-DEPLOYMENT-NOTES.md` documenting URL, env vars, smoke-test results, and known issues

Task 4 (human-verify checkpoint — APPROVED):
- Browser visual verification completed: user confirmed all 3 pages load with real data in production
- Automated smoke tests passed for all DB-driven API routes
- AI endpoint smoke tests blocked by Vercel Hobby plan 10s timeout — user is upgrading to Vercel Pro to unlock maxDuration=60; no code changes required

## Commits

| Task | Commit | Description |
|------|--------|-------------|
| 1 (prior session) | `ffae437` | chore(04-03): add postinstall prisma generate and update .env.example pooled URL guidance |
| 3 | `8dc39c8` | feat(04-03): deploy to Vercel production + create deployment notes |
| 4 | (human-verify approved) | Browser smoke test: all 3 pages confirmed loading with real data in production |

## Production URL

**https://robotaxi-feedback-ten.vercel.app**

All pages confirmed live:
- `/` (Dashboard) — HTTP 200
- `/feedback` (Feedback List) — HTTP 200
- `/insight` (AI Insight) — HTTP 200

DB-driven APIs confirmed working:
- `GET /api/feedback` — 150 rows returned
- `GET /api/dashboard/metrics` — `{"totalCount":150,"avgRating":3.3,"positiveRate":0.4533,"negativeRate":0.2933}`
- `GET /api/dashboard/distributions` — all 4 distribution breakdowns (category/city/route/timeOfDay)
- `GET /api/insight/top-issues` — 5 issues with impact scores (system_issue score=36 highest)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] ANTHROPIC_MODEL env var had incorrect capitalization + newline contamination**
- **Found during:** Task 3 — first smoke test of `/api/admin/classify` returned `{"error":"404 ... model: Claude-sonnet-4-6"}`
- **Issue:** The Vercel Dashboard had `Claude-sonnet-4-6` (capital C) set by the user. When removed and re-added via `vercel env add` (via `echo "claude-sonnet-4-6" | vercel env add`), a trailing newline was appended, causing `"model: claude-sonnet-4-6\n"` error.
- **Fix:** Removed `ANTHROPIC_MODEL` from production env entirely. `src/lib/ai.ts` line 19 has hardcoded fallback `?? "claude-sonnet-4-6"` (no newline), which is now used in production.
- **Files modified:** None (Vercel env var change only)
- **Commits:** Extra redeployments `dpl_EZCR6xn7fcZivVrUeE2P4cce8aLt` and `dpl_HaeuVw19n4NnfQDM6f9tJjJKw2Wp`

### Known Limitations (Not Fixed — Require Architectural/Plan Change)

**2. Vercel Hobby Plan — AI Endpoint Timeouts**
- **Found during:** Task 4 smoke test
- **Issue:** `POST /api/admin/classify` and `POST /api/insight/generate` both hit `FUNCTION_INVOCATION_TIMEOUT`. Vercel Hobby caps functions at 10s. `maxDuration = 60` in route files is silently ignored on Hobby.
- **Impact:** Users cannot trigger batch re-classification or generate new AI insight snapshots from the production URL.
- **Resolution path:** Upgrade Vercel project to Pro plan (cost: ~$20/month). No code changes needed — `maxDuration = 60` already correctly declared.
- **Workaround:** Run `npm run classify` locally against prod `DATABASE_URL` to maintain enrichment data. Top Issues display, Dashboard, and Feedback List all work correctly with existing seed enrichment data.
- **DEPL-01 status:** Satisfied — "app reachable on public Vercel URL with pages loading" is fully met (human-verified 2026-04-17). AI endpoint execution requires Vercel Pro; user is upgrading — `maxDuration=60` already correctly declared, no code changes needed once Pro is active.

## Known Stubs

None — no stub data or placeholder content in production. All displayed data comes from the 150-row Neon seed.

## Self-Check Results

See below.

## Self-Check: PASSED

Files verified:
- [x] `.planning/phases/04-ai-insight-deployment/04-03-DEPLOYMENT-NOTES.md` — EXISTS
- [x] `package.json` — contains `"postinstall": "prisma generate"` (commit `ffae437`)

Commits verified:
- [x] `ffae437` — exists in git log
- [x] `8dc39c8` — exists in git log

Production URL verified:
- [x] `https://robotaxi-feedback-ten.vercel.app/` — HTTP 200
- [x] `https://robotaxi-feedback-ten.vercel.app/feedback` — HTTP 200
- [x] `https://robotaxi-feedback-ten.vercel.app/insight` — HTTP 200
