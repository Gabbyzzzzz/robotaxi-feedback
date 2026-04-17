---
phase: 01-foundation-seed-data
plan: 03
subsystem: infra
tags: [typescript, i18n, constants, vitest, prisma-enums]

# Dependency graph
requires:
  - phase: 01-foundation-seed-data
    provides: Prisma schema enums (Category, Sentiment, Severity, FeedbackSource, TimeOfDay, Weather, FeedbackStatus) exported via src/types/enums.ts
provides:
  - Chinese label maps for every Prisma enum (CATEGORY_LABELS, SENTIMENT_LABELS, SEVERITY_LABELS, FEEDBACK_SOURCE_LABELS, TIME_OF_DAY_LABELS, WEATHER_LABELS, FEEDBACK_STATUS_LABELS, CITY_LABELS, RATING_LABELS)
  - Ordered display arrays for filter dropdowns (CATEGORY_ORDER, SENTIMENT_ORDER, SEVERITY_ORDER, FEEDBACK_SOURCE_ORDER, TIME_OF_DAY_ORDER, WEATHER_ORDER, FEEDBACK_STATUS_ORDER, CITY_ORDER, RATING_ORDER)
  - Badge-class maps (SENTIMENT_BADGE_CLASS, SEVERITY_BADGE_CLASS) for shadcn slate-theme semantic colors
  - Impact Score severity weights (SEVERITY_WEIGHTS: critical=3, high=3, medium=2, low=1)
  - getLabel(map, value) helper with graceful fallback (returns raw value on miss, never throws)
  - Vitest test infrastructure (vitest.config.ts, npm test / test:watch scripts)
  - Parity test guardrail — any new enum value in schema.prisma without a Chinese label fails CI
affects: [phase-02-feedback-list, phase-03-dashboard, phase-04-ai-insight]

# Tech tracking
tech-stack:
  added: [vitest@4.1.4, "@vitest/ui"]
  patterns:
    - "English Prisma enum -> Chinese UI label via src/lib/constants.ts (single source of truth)"
    - "Components use getLabel(MAP, value) — never hardcode Chinese strings"
    - "Enum drift guardrail: parity test iterates Object.values(EnumObj) and asserts each value has a non-empty label"
    - "Severity weights encoded as data (SEVERITY_WEIGHTS record) so Impact Score formula is centralized"

key-files:
  created:
    - src/lib/constants.ts
    - src/lib/constants.test.ts
    - vitest.config.ts
  modified:
    - package.json (add test / test:watch scripts, add vitest deps)
    - package-lock.json (vitest + @vitest/ui install)

key-decisions:
  - "Place all English->Chinese label mapping in single file src/lib/constants.ts; components must import from here (CLAUDE.md code convention)"
  - "getLabel() returns the raw value on miss (not undefined, not throw) — UI never crashes on new DB enum values"
  - "SEVERITY_WEIGHTS encodes Impact Score formula inline: safety (critical/high)=3, functional (medium)=2, experience (low)=1"
  - "Vitest chosen as test runner — lightweight, native ESM, zero Next.js integration friction"
  - "City enum values are already Chinese strings, but still exposed through CITY_LABELS/CITY_ORDER for uniform filter UI API"
  - "Parity test uses Object.values(EnumObj) from @prisma/client runtime values — test fails automatically on schema.prisma enum additions"

patterns-established:
  - "i18n label mapping: const XXX_LABELS: Record<PrismaEnum, string> = { ... }; const XXX_ORDER: PrismaEnum[] = [ ... ];"
  - "Badge styling: const XXX_BADGE_CLASS: Record<PrismaEnum, string> = { ... 'bg-rose-100 text-rose-700 border-rose-200' ... } — shadcn slate theme semantic colors"
  - "Safe label lookup: getLabel<K extends string | number>(map, value): string — never throws, never undefined"
  - "Parity test utility: expectEveryEnumHasLabel(name, EnumObj, labels) iterates Object.values(EnumObj) and asserts non-empty label presence"

requirements-completed: [INFRA-05]

# Metrics
duration: 3min
completed: 2026-04-17
---

# Phase 01 Plan 03: Constants Module (Chinese labels) Summary

**Single-source-of-truth Chinese label maps for every Prisma enum, with getLabel() safe fallback, Impact Score severity weights, and a Vitest parity test that fails CI on any future enum drift.**

## Performance

- **Duration:** 3 min
- **Started:** 2026-04-17T03:34:41Z
- **Completed:** 2026-04-17T03:37:08Z
- **Tasks:** 2
- **Files modified:** 4 (2 created, 2 modified + 1 new config file)

## Accomplishments

- `src/lib/constants.ts` (229 lines) exports 9 label maps, 9 ordered arrays, 2 badge-class maps, SEVERITY_WEIGHTS, getLabel() helper, ALL_XXX_VALUES arrays, and CityValue/RatingValue literal types
- `src/lib/constants.test.ts` — 13 tests across 4 suites validate enum parity, Impact Score weights, getLabel fallback, CATEGORY_ORDER completeness
- Vitest installed and wired up (`npm test` exits 0 with 13/13 passing in 182ms)
- TypeScript still compiles cleanly (`npx tsc --noEmit` exit 0) — `Record<Category, string>` types bind directly to Prisma-generated enum literals
- INFRA-05 guardrail in place: adding a new enum value to schema.prisma without updating constants.ts will now fail CI

## Task Commits

Each task was committed atomically:

1. **Task 1: Write src/lib/constants.ts** — `3eeed61` (feat)
2. **Task 2: Add Vitest and enum-label parity tests** — `1fa48a3` (test)

**Plan metadata:** (to be added in final commit below)

_Note: This plan was tagged tdd="true" but operates as a paired implementation-then-test flow — Task 1 wrote the labels derived from DATA-SCHEMA.md §2.2, Task 2 wrote tests that pin those mappings against the Prisma enum source of truth. Both committed separately for traceability._

## Files Created/Modified

- `src/lib/constants.ts` (created, 229 lines) — Chinese label maps, ordered arrays, badge-class maps, SEVERITY_WEIGHTS, getLabel helper
- `src/lib/constants.test.ts` (created, 114 lines) — 13-test parity suite
- `vitest.config.ts` (created) — node environment, `@` -> `./src` alias, matches `src/**/*.test.ts(x)`
- `package.json` (modified) — add `test: vitest run`, `test:watch: vitest`, add vitest + @vitest/ui devDeps
- `package-lock.json` (modified) — 35 packages added (vitest toolchain)

## Decisions Made

- **Single source of truth:** All English→Chinese label mapping lives in `src/lib/constants.ts`. Components import from here, never hardcode Chinese strings. Enforced by CLAUDE.md convention and will be spot-checked in Phase 2+ code reviews.
- **Fail-soft lookup:** `getLabel(map, value)` returns the raw value string on miss rather than `undefined` or throwing. Future DB enum additions won't crash UI — labels gracefully degrade to the English literal until constants.ts is updated.
- **Encoded formula:** `SEVERITY_WEIGHTS` puts the Impact Score formula in data, not in Insight-page code. When the AI Insight page is built (Phase 4), the formula reads `SEVERITY_WEIGHTS[enrichment.severity]` — no magic numbers scattered across components.
- **Vitest over Jest:** ESM-native, zero config, works with TypeScript out of the box, no Next.js integration friction. @vitest/ui included for local debugging.
- **City API uniformity:** City values are already Chinese, but exposed through CITY_LABELS/CITY_ORDER anyway so filter UI components have one consistent API across all dimensions (`<Filter options={XXX_ORDER} labels={XXX_LABELS} />`).

## Deviations from Plan

None - plan executed exactly as written.

All label values, ordered arrays, and test assertions match the plan's `<action>` block byte-for-byte. All acceptance criteria met on first run:
- File and symbol grep checks pass
- All 8 Category Chinese labels present (接驾体验/驾驶平稳度/路线规划/系统故障/车内环境/信任与安全感/正面反馈/其他)
- All 4 severity labels (低/中/高/严重) and weights (critical=3, high=3, medium=2, low=1)
- 13/13 tests pass, 0 failures (plan requires >= 11)
- `npx tsc --noEmit` exit 0

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required for this plan.

## Next Phase Readiness

- **Phase 2 (Feedback List):** Ready to import `getLabel`, `CATEGORY_LABELS`, `SEVERITY_LABELS`, `SENTIMENT_LABELS`, `FEEDBACK_SOURCE_LABELS`, `TIME_OF_DAY_LABELS`, `WEATHER_LABELS`, `CITY_LABELS` for list rows and filter dropdowns. Ordered arrays (`*_ORDER`) ready for deterministic filter UI rendering.
- **Phase 3 (Dashboard):** Badge-class maps (`SENTIMENT_BADGE_CLASS`, `SEVERITY_BADGE_CLASS`) ready for chart legend styling.
- **Phase 4 (AI Insight):** `SEVERITY_WEIGHTS` ready for Impact Score computation — just multiply `freq × SEVERITY_WEIGHTS[severity] × negative_ratio`.
- **Plan 01-05 (seed script):** Can import ALL_*_VALUES arrays to drive random distribution sampling.
- **Remaining Phase 1 blocker:** Plan 01-05 still needs real DATABASE_URL in .env.local + `npx prisma migrate deploy` before it can seed. Plan 01-04 still blocked on ANTHROPIC_API_KEY placeholder (per STATE.md).

## Self-Check: PASSED

Files verified to exist on disk:
- FOUND: src/lib/constants.ts
- FOUND: src/lib/constants.test.ts
- FOUND: vitest.config.ts

Commits verified in git log:
- FOUND: 3eeed61 (Task 1: feat(01-03): add Chinese label constants for all enums)
- FOUND: 1fa48a3 (Task 2: test(01-03): add Vitest and enum-label parity tests)

Verification commands re-run at summary time:
- `npm test` exit 0, 13/13 passed
- `npx tsc --noEmit` exit 0

---
*Phase: 01-foundation-seed-data*
*Completed: 2026-04-17*
