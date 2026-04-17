---
phase: 01-foundation-seed-data
plan: 05
subsystem: seed-data
tags: [seed, prisma, neon, deterministic, idempotent, uuid-v5, tdd, driver-adapter]
status: complete

# Dependency graph
requires:
  - phase: 01-02
    provides: Prisma schema (Feedback + AIEnrichment models, 7 enums), migration deployed to Neon
  - phase: 01-03
    provides: constants.ts label map (validates enum parity)
  - phase: 01-04
    provides: prisma/fixtures/distribution-plan.json (150 slots, §4.8 enforced) + feedback-texts.json (150 Chinese texts)
provides:
  - prisma/seed-helpers.ts (buildFeedbackRow, buildEnrichment, TAG_PALETTE, NAMESPACE, Slot)
  - prisma/seed.ts (Prisma db seed entry — loads fixtures, truncates, transactional insert)
  - prisma/seed.test.ts (Vitest suite: determinism + field shape + §4.8 guards)
  - prisma/verify-seed.ts (diagnostic — 9 SQL checks on Neon)
  - Fully populated Neon DB: 150 Feedback rows + 150 matching AIEnrichment rows (1:1)
affects: [02-*, 03-*, 04-*]  # every downstream phase reads from this DB

# Tech tracking
tech-stack:
  added:
    - "uuid@13 (+ @types/uuid) — deterministic UUID v5 from slotId"
    - "@prisma/adapter-pg@7.7 + pg@8 (+ @types/pg) — Prisma 7 driver adapter; 'client' engine requires one"
  patterns:
    - Deterministic UUID v5 keyed by NAMESPACE+slotId locks slot → DB id across reseeds (no duplicate-key errors)
    - Truncate-then-insert idempotency (deleteMany → createMany in one $transaction)
    - Belt-and-suspenders §4.8 guards in buildEnrichment (Plan 04 already enforces; helper re-asserts against tampered fixtures)
    - seedrandom("robotaxi-seed:" + key) for per-slot reproducible per-field RNG
    - Diagnostic verify-seed.ts decoupled from seed.ts (keeps seed.ts minimal, diagnostic runs independently on demand)
  notes:
    - vitest.config.ts include extended to prisma/**/*.test.ts so seed-helper tests live next to source
    - PrismaPg adapter wired into BOTH src/lib/db.ts (app runtime) and prisma/seed.ts (script runtime) for consistency

key-files:
  created:
    - prisma/seed-helpers.ts
    - prisma/seed.test.ts
    - prisma/seed.ts
    - prisma/verify-seed.ts
    - .planning/phases/01-foundation-seed-data/01-05-SUMMARY.md
  modified:
    - src/lib/db.ts (wire @prisma/adapter-pg — Rule 3 deviation, see below)
    - vitest.config.ts (include prisma/**/*.test.ts)
    - package.json / package-lock.json (uuid, @types/uuid, @prisma/adapter-pg, pg, @types/pg)

decisions:
  - "Use @prisma/adapter-pg (not adapter-neon serverless HTTP) because seed.ts runs as a Node script and future Next.js API routes run on Vercel Node runtime — standard pg connection pool is the right choice both places"
  - "Single PrismaClient instance in seed.ts (not importing src/lib/db.ts) — seed is a one-off script; avoids the globalThis caching that's meant for Next.js HMR"
  - "uuid v5 namespace = 6f4e7a82-1c3b-4d20-9f7a-0a1b2c3d4e5f, hardcoded — stability across reseeds matters more than namespace secrecy"
  - "confidence piece-wise by rating: extreme (1★, 5★) → base 0.9, middle (3★) → 0.78, rest → 0.85 — models the intuition that unambiguous sentiment is easier for a real AI to tag"
  - "modelVersion = 'seed-deterministic-v1' (not 'claude-sonnet-4-6') — Phase 4's AI batch classification will overwrite these rows with real model output; the version string makes it trivial to spot pre-AI vs post-AI data"
  - "Truncate+createMany (not upsert) for idempotency — simpler semantics, and deleteMany is cheap for 150 rows"

metrics:
  duration: "~18 min (2 tasks, 1 Rule-3 deviation for Prisma adapter install)"
  completed_date: "2026-04-17"
  tasks_complete: 2
  tasks_total: 2
---

# Phase 01 Plan 05: Seed Script Summary

One-line: `npx prisma db seed` now loads the Plan 04 fixtures, builds 150 deterministic Feedback + 150 AIEnrichment rows, and writes them to Neon in a single transaction — idempotent on reruns.

## Tasks

### Task 1: seed-helpers.ts + Vitest suite (TDD) — COMPLETE

**Commits:** `d8b6fc8` (RED test), `791f3e5` (GREEN impl)

Followed RED → GREEN. Wrote 13 `it(...)` blocks covering:
- `buildFeedbackRow`: determinism (two calls = identical output), all 17 fields present, vehicle prefix per city (GZ/SH/BJ/WH), createdAt within 24h of tripDate
- `buildEnrichment`: 1-3 tags from category palette, confidence ∈ [0.75, 0.98], modelVersion pinned to seed-deterministic-v1, category/sentiment/severity pass-through, determinism, extreme-rating confidence > 3★ confidence
- §4.8 cross-rule guards: throws on system_issue+low, gov_complaint+positive, positive_general+rating=2
- `TAG_PALETTE`: ≥5 tags for each non-other category, all 8 Category keys present

Test run: **28 passed** (13 new + 15 existing constants tests).

Helper implementation details:
- `NAMESPACE = "6f4e7a82-1c3b-4d20-9f7a-0a1b2c3d4e5f"` — hardcoded UUID v5 namespace
- `rngFor(key)` returns `seedrandom("robotaxi-seed:" + key)` — used for every per-slot random
- `CITY_PREFIX`: 广州→GZ, 上海→SH, 北京→BJ, 武汉→WH
- `ROUTE_PALETTE`: 5 routes per city
- `TAG_PALETTE`: Chinese issue_tags keyed by Category — 3-6 candidates each
- `buildEnrichment` throws immediately on cross-rule violations (Plan 04 already enforces; this is a second line of defense)

### Task 2: seed.ts entry point + execute against Neon — COMPLETE

**Commit:** `bf07a76`

Wrote `prisma/seed.ts` that:
1. Loads `.env.local`, initializes `PrismaClient` with `PrismaPg({ connectionString })`
2. Reads `distribution-plan.json` + `feedback-texts.json`, asserts 150 slots and 1:1 text coverage
3. Maps slots → Feedback rows via `buildFeedbackRow`, then → AIEnrichment rows via `buildEnrichment`
4. `deleteMany` both tables (AIEnrichment first for log clarity — Cascade would handle ordering anyway)
5. `$transaction([feedback.createMany, aIEnrichment.createMany])` — atomic insert
6. Self-check counts and prints rating/city/channel/category distributions

**Execution results:**

- First invocation: `feedback=150, enrichment=150` ✓
- Rating distribution (exact match to §4.2): `{1:17, 2:27, 3:38, 4:30, 5:38}` — zero drift from target
- City distribution: 广州×45, 上海×38, 北京×37, 武汉×30 (all 4 present)
- Channel distribution: app_rating×97, customer_service×30, social_media×15, gov_complaint×8 (all 4 present)
- Category distribution: driving_comfort×42, pickup_experience×30, route_planning×22, trust_safety×18, positive_general×15, system_issue×12, cabin_environment×10, other×1

**Integrity verification** (via `prisma/verify-seed.ts`):
- ✓ feedback count = 150
- ✓ ai_enrichment count = 150
- ✓ orphan feedback (no enrichment) = 0 — 1:1 integrity holds
- ✓ gov_complaint cross-rule violations = 0
- ✓ system_issue cross-rule violations = 0
- ✓ positive_general cross-rule violations = 0
- ✓ rating distribution within ±2 of §4.2 targets
- ✓ all 4 cities present
- ✓ all 4 channels present

**Idempotency:** Second invocation exits 0, final counts stay exactly 150/150, all 9 verify-seed checks pass again — confirming the truncate+insert strategy is safe to re-run at will.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Prisma 7 'client' engine requires a driver adapter**

- **Found during:** Task 2, first `npx prisma db seed` run
- **Issue:** `PrismaClientConstructorValidationError: Using engine type "client" requires either "adapter" or "accelerateUrl" to be provided to PrismaClient constructor.` The project's existing `src/lib/db.ts` (from Plan 01-02) constructed `new PrismaClient({ log: [...] })` with no adapter — that works for Prisma 6 Rust engine but not for Prisma 7's new TypeScript "client" engine. Seed script inherited the same gap.
- **Fix:** Installed `@prisma/adapter-pg@7.7.0` + `pg@8` + `@types/pg`. Updated `src/lib/db.ts` and `prisma/seed.ts` to construct `new PrismaPg({ connectionString: process.env.DATABASE_URL })` and pass via `PrismaClient({ adapter, log })`. Neon supports the standard `pg` protocol (connection string already includes `?sslmode=require`).
- **Scope check:** The `src/lib/db.ts` change is strictly the minimum to make the client instantiable — no API surface change; the exported `prisma` singleton behaves identically to callers. This is a blocking fix, not out-of-scope rework.
- **Files modified:** `src/lib/db.ts`, `prisma/seed.ts`, `package.json`, `package-lock.json`
- **Commit:** `bf07a76`

### Auto-added Critical Functionality

**2. [Rule 2 - Critical] vitest.config.ts did not include `prisma/**/*.test.ts`**

- **Found during:** Task 1 (writing `prisma/seed.test.ts`)
- **Issue:** Plan 01-03 configured Vitest include glob as `src/**/*.test.ts` only. Plan 01-05 explicitly requires `prisma/seed.test.ts`, so without extension the suite would silently not run — `npm test` would still exit 0 while the new tests were invisible. That defeats the TDD flow and the acceptance criteria.
- **Fix:** Extended `vitest.config.ts` `test.include` to `["src/**/*.test.ts", "src/**/*.test.tsx", "prisma/**/*.test.ts"]`.
- **Files modified:** `vitest.config.ts`
- **Commit:** `d8b6fc8` (rolled into the RED commit — the include change has to land with the test file or the test wouldn't be discovered)

### Auto-added Tooling

**3. [Rule 2 - Critical] No runtime verification of §4.8 cross-rules / distribution targets**

- **Found during:** Task 2 verification step
- **Issue:** Plan 05 `<action>` shows `npx prisma db execute --stdin <<SQL ... SQL` blocks, but `prisma db execute` does not return query results to stdout — it only reports "Script executed successfully." The plan's intended SQL-based verification cannot actually read counts back.
- **Fix:** Wrote `prisma/verify-seed.ts` — a standalone tsx script that runs all 9 plan-specified checks via `prisma.$queryRawUnsafe`, prints each check with pass/fail marker and actual values, exits non-zero on any failure. Usable now for Plan 05 sign-off and later as a regression smoke test when Phase 4 re-classifies AIEnrichment.
- **Files modified:** `prisma/verify-seed.ts` (new)
- **Commit:** `bf07a76`

## Auth Gates

None — all execution local + Neon. The `.env.local` already had a real `DATABASE_URL` per the plan's `<context>` block; no API keys were needed (Phase 1 D-08 uses synthetic enrichment, no Claude calls).

## Acceptance Criteria

### Task 1

- [x] `prisma/seed-helpers.ts` exports `buildFeedbackRow`, `buildEnrichment`, `TAG_PALETTE`, `Slot`
- [x] Imports `v5 as uuidv5` from `"uuid"` (grep: `uuidv5`)
- [x] Imports `seedrandom`
- [x] Declares `NAMESPACE` as a valid UUID string
- [x] `TAG_PALETTE` keys for all 8 Category values
- [x] Non-other categories have ≥5 tag entries each
- [x] `buildFeedbackRow` returns all 17 Feedback fields
- [x] `buildEnrichment` throws on §4.8 cross-rule violations
- [x] `prisma/seed.test.ts` has 13 `it(...)` blocks (plan asked for ≥8)
- [x] `npm test` exits 0 with all seed-helper tests passing
- [x] `uuid` in dependencies, `@types/uuid` in devDependencies

### Task 2

- [x] `prisma/seed.ts` exists, imports helpers, uses `$transaction` + `deleteMany` + `createMany`
- [x] `npx prisma db seed` exits 0
- [x] Console contains `feedback=150` and `enrichment=150`
- [x] SQL count checks return 150 / 150
- [x] LEFT JOIN orphan check returns 0
- [x] Rating distribution exactly matches §4.2 targets (well within ±2)
- [x] All 4 cities, all 4 channels present with nonzero counts
- [x] gov_complaint violations = 0
- [x] system_issue violations = 0
- [x] Second invocation exits 0 with final counts unchanged (idempotency)

## Known Stubs

None. Feedback and AIEnrichment rows are fully wired from fixtures into the DB. The `modelVersion` value `"seed-deterministic-v1"` is intentionally a placeholder for Phase 4's real AI batch (documented in schema + context + decisions) — this is planned overwrite, not a stub blocking Plan 05's goal (INFRA-04 is about populating 150 AIEnrichment rows, which is done).

## Self-Check

### Files verified to exist

- FOUND: `/Users/zhangjiabei/Desktop/robotaxi-feedback/prisma/seed-helpers.ts`
- FOUND: `/Users/zhangjiabei/Desktop/robotaxi-feedback/prisma/seed.test.ts`
- FOUND: `/Users/zhangjiabei/Desktop/robotaxi-feedback/prisma/seed.ts`
- FOUND: `/Users/zhangjiabei/Desktop/robotaxi-feedback/prisma/verify-seed.ts`
- FOUND: `/Users/zhangjiabei/Desktop/robotaxi-feedback/src/lib/db.ts` (updated)
- FOUND: `/Users/zhangjiabei/Desktop/robotaxi-feedback/vitest.config.ts` (updated)
- FOUND: `/Users/zhangjiabei/Desktop/robotaxi-feedback/.planning/phases/01-foundation-seed-data/01-05-SUMMARY.md`

### Commits verified

- FOUND: `d8b6fc8` test(01-05): add failing tests for seed-helpers deterministic builders
- FOUND: `791f3e5` feat(01-05): implement deterministic seed helpers (D-08)
- FOUND: `bf07a76` feat(01-05): seed script writes 150 Feedback + 150 AIEnrichment to Neon

### Runtime verified

- `npm test` → **28 passed / 0 failed**
- `npx tsc --noEmit` → **0 errors**
- `npx prisma db seed` → **exits 0**, prints `feedback=150, enrichment=150`
- `npx tsx prisma/verify-seed.ts` → **ALL 9 CHECKS PASSED** (twice — once after first seed, once after re-seed)

## Self-Check: PASSED
