---
phase: 01-foundation-seed-data
plan: 04
subsystem: seed-data
status: blocked
tags: [seed-data, claude-api, distribution-plan, fixtures, tsx-script, idempotent]

# Dependency graph
requires:
  - phase: 01-01
    provides: src/lib/ai.ts (anthropic client + MODEL), .env.local with ANTHROPIC_API_KEY placeholder, tsx dev-dep
provides:
  - prisma/generate-feedback-texts.ts (standalone tsx generator for distribution plan + Claude-generated Chinese feedback texts)
  - Constraint-satisfying 150-slot distribution plan algorithm (deterministic via seedrandom "robotaxi-v1")
  - Batched Claude API caller (BATCH_SIZE=25) with partial-fixture checkpointing and D-07 idempotency
  - npm script `seed:texts`
  - prisma/fixtures/ directory (ready to receive fixtures once API call completes)
affects: [01-05]
blocked_on:
  - ANTHROPIC_API_KEY in .env.local (currently placeholder "sk-ant-...")

# Tech tracking
tech-stack:
  added:
    - "seedrandom@3 (+ @types/seedrandom) — deterministic RNG for reproducible distribution"
  patterns:
    - Constraint-first category/channel assignment (restricted categories placed into allowed rating buckets before free categories fill the rest)
    - Batched Claude API calls with partial-fixture write-after-batch for crash recovery
    - Idempotency via existsSync + key-coverage check on feedback-texts.json (D-07)
    - System prompt pins §4.9 style rules (forbid templated openers, require edge-case contexts)
    - env loading via dotenv.config({ path: ".env.local" })
  notes:
    - tsx runs this script directly (no compilation step)
    - Weather distribution (sunny 50 / cloudy 25 / rainy 17 / foggy 8) is a documented proxy — DATA-SCHEMA.md does not fix weather percentages

key-files:
  created:
    - prisma/generate-feedback-texts.ts
    - prisma/fixtures/.gitkeep
  modified:
    - package.json (+ seed:texts script, + seedrandom dev-dep)
    - package-lock.json
  pending:
    - prisma/fixtures/distribution-plan.json (blocked on Task 2 execution)
    - prisma/fixtures/feedback-texts.json (blocked on API key)

decisions:
  - Pre-assign restricted categories/channels first (constraint-satisfaction), then fill free slots by weighted random — avoids late-slot deadlock where only disallowed categories remain
  - Weather proxy distribution (75/37/25/13) documented in code; not in §4.8 spec
  - Halt on placeholder API key rather than attempt-and-fail — preserves fixture state for resumable idempotent re-run

metrics:
  duration: "~10 min (blocked before Task 2 API execution)"
  completed_date: "2026-04-17 (BLOCKED)"
  tasks_complete: 1
  tasks_total: 2
---

# Phase 01 Plan 04: Seed-Text Generator Summary

**Status:** BLOCKED — Task 2 halted at authentication gate (placeholder ANTHROPIC_API_KEY).

Built the deterministic 150-slot distribution planner and batched Claude text generator (`prisma/generate-feedback-texts.ts`) with idempotent fixture caching. Distribution algorithm enforces all §4.8 cross-rules with zero violations in dry-run. Texts generation is blocked pending a real `ANTHROPIC_API_KEY` in `.env.local`.

## Tasks

### Task 1: Write generator script — COMPLETE

**Commits:** `c313de9` (initial), `4431885` (bug fix)

Produced `prisma/generate-feedback-texts.ts` — a standalone tsx script with three phases:

**Part A — Distribution plan (deterministic, no API).** Uses `seedrandom("robotaxi-v1")` to generate exactly 150 slots with:
- Rating counts per §4.2: 5×38, 4×30, 3×38, 2×27, 1×17
- Category counts per §4.3: driving_comfort×42, pickup_experience×30, route_planning×22, trust_safety×18, system_issue×12, cabin_environment×10, positive_general×15, other×1
- City per §4.4: 广州×45, 上海×38, 北京×37, 武汉×30
- Channel per §4.5: app_rating×97, customer_service×30, social_media×15, gov_complaint×8
- TimeOfDay per §4.6: morning_peak×38, daytime×45, evening_peak×45, night×22
- Weather proxy: sunny×75, cloudy×37, rainy×25, foggy×13
- is_first_ride: 30 slots (20%) with §4.8 trust_safety 60% bias
- Sentiment/severity derived per §4.8 (rating→sentiment, category/weather→severity)

All §4.8 cross-rules hard-asserted post-build:
- `system_issue` → rating 1-2 + severity high/critical
- `gov_complaint` → rating 1-2 + sentiment negative
- `positive_general` → rating 4-5 + sentiment positive
- `driving_comfort + rainy/foggy` → severity high/critical
- rating 1-2 → negative / rating 3 → neutral / rating 4-5 → positive

Dry-run output confirmed zero violations across all rules.

**Part B — Text generation via Claude API.** Chunks todo-slots into batches of 25. Each batch calls `anthropic.messages.create` with a system prompt pinning §4.9 style (forbid templated openers, match rating sentiment, mention category keywords, honor edge-case context tags). Response parsed as JSON array `[{slotId, text}]` with two retries on parse failure. Partial fixture written after each batch (crash-safe resume).

**Part C — Validation.** Asserts 150 non-empty texts, length 5-200, no literal duplicates. Prints distribution summary + edge-case mention counts (孩/老, 施工, 紧急/故障/SOS/卡住/停在, 雨/雾).

**Idempotency (D-07):** On re-run, if `prisma/fixtures/feedback-texts.json` exists and covers all 150 slot IDs, the script logs `"texts fixture already complete — skipping API calls (D-07)"` and exits without any API call.

Acceptance criteria verified:
- [x] File exists at `prisma/generate-feedback-texts.ts`
- [x] Imports `anthropic` + `MODEL` from `../src/lib/ai`
- [x] Uses seedrandom with literal seed `"robotaxi-v1"`
- [x] Declares `BATCH_SIZE = 25`
- [x] Loads env via dotenv from `.env.local`
- [x] Implements `buildDistributionPlan`, `generateTexts`, `validate` as named functions
- [x] Idempotency guard via `existsSync` + key coverage check
- [x] `prisma/fixtures/.gitkeep` created
- [x] `package.json` scripts.seed:texts = `"tsx prisma/generate-feedback-texts.ts"`
- [x] seedrandom + @types/seedrandom installed as devDependencies
- [x] `npx tsc --noEmit -p tsconfig.json` exits 0 (only pre-existing unrelated `src/lib/db.ts` error remains; out of scope)
- [x] System prompt contains `严格规则` and `Robotaxi 乘客反馈写手`

### Task 2: Execute generator + commit fixtures — BLOCKED

**Preflight failed.** Per the plan's Step 1:

```
ANTHROPIC_API_KEY in .env.local looks like a placeholder. Set a real key
from https://console.anthropic.com/settings/keys (ensure >= $2 credit
balance) before running this task.
```

Current `.env.local` content: `ANTHROPIC_API_KEY="sk-ant-..."` — placeholder from Plan 01's scaffolding.

Distribution plan generation was attempted in a dry-run to verify Task 1's algorithm; it produced a valid 150-slot `distribution-plan.json` (since deleted; deterministic — cheap to regenerate). The API-dependent text generation cannot proceed without a real key.

**Resume procedure (for the user):**

1. Obtain an Anthropic API key:
   - Visit https://console.anthropic.com/settings/keys
   - Create a new key (click "Create Key")
   - Ensure your account has ≥ $2 credit balance (actual cost of this run is < $1)
2. Edit `/Users/zhangjiabei/Desktop/robotaxi-feedback/.env.local`:
   - Replace `ANTHROPIC_API_KEY="sk-ant-..."` with your real key
3. From the repo root, run:
   ```
   npm run seed:texts
   ```
4. Expected console output:
   - `[gen] wrote distribution plan (150 slots)`
   - `[gen] 需生成 150/150 条文本`
   - `[gen] batch 1/6 开始生成 25 条...`
   - … (6 batches total)
   - `[gen] done: 150 texts`
   - Distribution + edge-case stats summary
5. Then run the second invocation to prove D-07 idempotency:
   ```
   npm run seed:texts
   ```
   Expect: `[gen] texts fixture already complete — skipping API calls (D-07)`
6. Commit both fixtures:
   ```
   git add prisma/fixtures/distribution-plan.json prisma/fixtures/feedback-texts.json
   git commit -m "feat(01-04): generate 150-slot distribution plan + Chinese feedback texts"
   ```

## Authentication Gate

**Gate type:** `human-action` — cannot be automated. A valid API key is provider-side state.

**What was attempted:**
- Detected placeholder key via regex: `grep -q '^ANTHROPIC_API_KEY="sk-ant-[A-Za-z0-9_-]\{20,\}"' .env.local` → returns `PLACEHOLDER`
- Confirmed no `ANTHROPIC_API_KEY` in shell environment either
- Halted before attempting API call to preserve fixture atomicity (per plan Step 1)

**Awaiting user:** Replace placeholder in `.env.local` with real key; then `npm run seed:texts` picks up from there (idempotent).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Distribution allocator deadlock at slot 148+**

- **Found during:** Task 1 post-write dry-run of `buildDistributionPlan()`
- **Issue:** The initial greedy per-slot allocator could consume all non-restricted categories for rating-5 slots and leave only `system_issue` (disallowed for rating ≥ 3) in the quota. Triggered at slot 148 with `rating=5`, no allowed categories.
- **Fix:** Refactored into constraint-satisfaction:
  - `assignCategoriesToRatings()` pre-places all `positive_general` into rating 4-5 slots and all `system_issue` into rating 1-2 slots up front, then fills the remaining slots from free categories via weighted random.
  - `assignChannelsToRatings()` similarly pre-places all `gov_complaint` into rating 1-2 slots first.
- **Files modified:** `prisma/generate-feedback-texts.ts`
- **Commit:** `4431885`
- **Verification:** 150-slot dry-run shows zero cross-rule violations, exact target distributions, and deterministic output under `RNG_SEED = "robotaxi-v1"`.

### Auth Gates

**1. [human-action] ANTHROPIC_API_KEY placeholder in .env.local**

- **Task:** 2 (Execute generator)
- **Needed:** Real Anthropic API key from https://console.anthropic.com/settings/keys
- **Outcome:** Halted per plan Step 1; clean resume procedure documented above.

## Known Stubs

None — the script is complete, but `prisma/fixtures/feedback-texts.json` is not yet written (blocked on auth gate, not a stub).

## Self-Check

### Files verified to exist:

- FOUND: `/Users/zhangjiabei/Desktop/robotaxi-feedback/prisma/generate-feedback-texts.ts`
- FOUND: `/Users/zhangjiabei/Desktop/robotaxi-feedback/prisma/fixtures/.gitkeep`
- FOUND: `/Users/zhangjiabei/Desktop/robotaxi-feedback/package.json` (scripts.seed:texts present)

### Commits verified:

- FOUND: `c313de9` (Task 1 initial)
- FOUND: `4431885` (Task 1 bug fix)

### Task 2 artifacts:

- MISSING: `prisma/fixtures/distribution-plan.json` (BLOCKED on Task 2 execution — requires real API key per plan Step 1 preflight)
- MISSING: `prisma/fixtures/feedback-texts.json` (BLOCKED on API key)

## Self-Check: BLOCKED

Task 1 artifacts present and committed. Task 2 artifacts missing by design (authentication gate halt per plan instructions). Plan cannot be marked complete; requirement INFRA-03 remains incomplete.
