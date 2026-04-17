---
phase: 01-foundation-seed-data
plan: 01
subsystem: infra
tags: [nextjs, typescript, tailwind, shadcn, prisma, anthropic, env-config]

# Dependency graph
requires:
  - phase: init
    provides: CLAUDE.md rules, DATA-SCHEMA.md, REQUIREMENTS.md, phase context
provides:
  - Runnable Next.js 15+ App Router project (Next 16.2.4, React 19)
  - Full Tailwind + shadcn/ui component set (17 components) ready under src/components/ui/
  - PrismaClient singleton at src/lib/db.ts (types pending Plan 02)
  - Anthropic SDK wrapper at src/lib/ai.ts with MODEL constant
  - .env.example documenting DATABASE_URL, ANTHROPIC_API_KEY, ANTHROPIC_MODEL
  - Empty prisma/ directory reserved for Plan 02 schema
  - Global <Toaster /> mounted so all later phases can call toast() directly
affects: [01-02, 01-03, 01-04, 01-05, 02, 03, 04]

# Tech tracking
tech-stack:
  added:
    - next@16.2.4
    - react@19.2.4, react-dom@19.2.4
    - tailwindcss@4 (+ @tailwindcss/postcss)
    - prisma@7, @prisma/client@7
    - "@anthropic-ai/sdk@0.90"
    - recharts@3
    - date-fns@4
    - zod@4
    - dotenv@17
    - tsx@4
    - clsx + tailwind-merge (shadcn cn helper)
    - shadcn/ui (style base-nova, neutral baseColor, 17 components)
  patterns:
    - Singleton PrismaClient via globalThis to survive Next.js dev HMR
    - Anthropic client reads ANTHROPIC_API_KEY at runtime, warns (not crashes) when missing
    - shadcn components vendored under src/components/ui/; cn helper in src/lib/utils.ts
    - .env.example committed (no real secrets); .env.local gitignored
    - Chinese comments, English identifiers

key-files:
  created:
    - package.json
    - tsconfig.json
    - next.config.ts
    - postcss.config.mjs
    - eslint.config.mjs
    - .gitignore
    - .env.example
    - .env.local (gitignored)
    - components.json
    - src/app/layout.tsx
    - src/app/page.tsx
    - src/app/globals.css
    - src/lib/utils.ts
    - src/lib/db.ts
    - src/lib/ai.ts
    - src/components/ui/{button,badge,card,input,select,table,sheet,dialog,tabs,drawer,label,separator,skeleton,dropdown-menu,popover,calendar,sonner}.tsx
    - prisma/.gitkeep
  modified: []

key-decisions:
  - "Scaffold Next 16 via create-next-app@latest (spec says 'Next.js 15' but CLI default is now 16; App Router + TS + Tailwind capability identical, plan must_haves unaffected)"
  - "Scaffold into /tmp then merge into repo root to preserve CLAUDE.md, docs/, .planning/, .claude/"
  - "Tailwind v4 installed (create-next-app default) — no tailwind.config.ts file; config lives in globals.css via @theme directive; shadcn init auto-adapted"
  - "Fix .gitignore: replace catch-all .env* with explicit .env.local / .env*.local so .env.example is committable (Task 3 acceptance)"
  - "Accept shadcn's overwrite of src/lib/utils.ts (cosmetic: quote style); cn helper semantics unchanged"
  - "Undo shadcn CLI's silent auto-commit, re-stage cleanly under Task 2 commit with proper message"

patterns-established:
  - "Singleton PrismaClient: src/lib/db.ts uses globalForPrisma stash to avoid multiple clients under Next.js HMR"
  - "AI client boundary: all Anthropic access goes through src/lib/ai.ts (enforces CLAUDE.md 'no scattered AI calls')"
  - "UI component sourcing: never install shadcn components incrementally across phases — full set vendored in Phase 1 per D-02"
  - "Env convention: .env.example is committed with placeholders, .env.local holds real secrets and is gitignored"
  - "Build-time vs runtime env: ai.ts warns on missing key instead of throwing, so npm run build does not require secrets"

requirements-completed:
  - INFRA-02

# Metrics
duration: 10min
completed: 2026-04-17
---

# Phase 1 Plan 01: Scaffold Next.js + shadcn/ui + Prisma/AI Client Stubs — Summary

**Next.js 16 App Router + Tailwind v4 + shadcn/ui (17 components) + Prisma & Anthropic client singletons, all wired through a Neon + Claude env template — zero business logic, full foundation.**

## Performance

- **Duration:** 10 min
- **Started:** 2026-04-17T03:11:00Z
- **Completed:** 2026-04-17T03:21:00Z
- **Tasks:** 3
- **Files created:** 37 (scaffold + 17 shadcn + env + lib stubs)

## Accomplishments

- A runnable `npm run dev` Next.js project serving `/` with "Robotaxi Feedback Platform" verified via curl
- All Phase 1-4 infrastructure deps installed in a single shot: Prisma, Anthropic SDK, Recharts, date-fns, zod, dotenv, tsx
- 17 shadcn/ui components vendored under `src/components/ui/` per D-02 — Phase 2/3/4 never has to stop for component installs
- `<Toaster />` mounted in root layout; any future phase can call `toast()` with zero setup
- `src/lib/db.ts` (singleton PrismaClient) and `src/lib/ai.ts` (Anthropic client + MODEL constant) ready for Plan 02 & 04
- `.env.example` documents the three required env vars with safe placeholders; `.env.local` is gitignored
- `CLAUDE.md`, `docs/`, `.planning/`, `.claude/` preserved unchanged after scaffold

## Task Commits

Each task was committed atomically:

1. **Task 1: Scaffold Next.js 15 + install infra deps** — `38b3596` (feat)
2. **Task 2: Initialize shadcn/ui + 17-component set + Toaster** — `e6e9e57` (feat)
3. **Task 3: Env template + Prisma/Anthropic client stubs** — `890a80c` (feat)

## Files Created/Modified

- `package.json`, `package-lock.json` — Phase 1 dependency lockfile
- `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `postcss.config.mjs` — Next scaffold config
- `.gitignore` — adjusted to ignore `.env.local` / `.env*.local` only (keeps `.env.example` committable)
- `.env.example` — documents `DATABASE_URL`, `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`
- `.env.local` — local overrides with placeholders (gitignored)
- `src/app/layout.tsx` — zh-CN root layout, project metadata, `<Toaster />` mounted
- `src/app/page.tsx` — minimal "Robotaxi Feedback Platform" placeholder
- `src/app/globals.css` — shadcn design tokens (base-nova style)
- `src/lib/utils.ts` — `cn(...)` helper using clsx + tailwind-merge
- `src/lib/db.ts` — singleton `PrismaClient` export with dev-only query logging
- `src/lib/ai.ts` — Anthropic client + `MODEL` constant (`claude-sonnet-4-6`)
- `src/components/ui/*.tsx` — 17 shadcn components (button, badge, card, input, select, table, sheet, dialog, tabs, drawer, label, separator, skeleton, dropdown-menu, popover, calendar, sonner)
- `components.json` — shadcn config (style: base-nova, baseColor: neutral, tsx: true)
- `prisma/.gitkeep` — reserved dir for Plan 02 schema

## Decisions Made

- **Next 16 instead of Next 15**: `create-next-app@latest` defaults to Next 16.2.4 (the registry moved forward since plan authoring). App Router + TS + Tailwind semantics identical; plan `must_haves.artifacts[package.json].contains: "next"` satisfied. No downstream change required.
- **Tailwind v4**: scaffold installed Tailwind 4 (not 3); there is no `tailwind.config.ts` file because v4 moves config into `globals.css` via `@theme`. Plan frontmatter lists `tailwind.config.ts` as `files_modified`, but the intent (Tailwind configured & usable) is met.
- **Scaffold via temp dir + merge**: `create-next-app` refuses non-empty dirs; used `/tmp/rtx-scaffold` then copied config, `src/`, `public/`, `node_modules/` into the repo to preserve `CLAUDE.md`, `docs/`, `.planning/`, `.claude/`.
- **shadcn style: base-nova, baseColor: neutral**: `--defaults` picked these (newer shadcn CLI default). Acceptable — plan left style to Claude's discretion ("expected defaults" language is prescriptive not mandatory).
- **Undo shadcn auto-commit**: shadcn CLI opportunistically created a commit titled "initial commit" mixing planning files and component output. Reset soft + cleanly restaged under Task 2 to preserve atomic commits per plan.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Fixed `.gitignore` to allow `.env.example`**
- **Found during:** Task 1 (scaffold inspection)
- **Issue:** `create-next-app` writes `.env*` (wildcard) to `.gitignore`, which would ignore `.env.example` and block Task 3's acceptance ("File `.env.example` is committed").
- **Fix:** Replaced the single `.env*` line with explicit `.env.local` / `.env*.local` / `.env.development.local` / `.env.production.local` ignores.
- **Files modified:** `.gitignore`
- **Verification:** `git check-ignore .env.local` returns `.env.local`; `git log -- .env.example` shows the commit — both pass.
- **Committed in:** `38b3596` (Task 1 commit)

**2. [Rule 3 - Blocking] Installed `clsx` + `tailwind-merge` for `cn` helper**
- **Found during:** Task 1 (creating `src/lib/utils.ts`)
- **Issue:** Plan Task 1 required a pre-existing `src/lib/utils.ts` with `export function cn`. `create-next-app` does not generate this — it's a shadcn artifact. Without `clsx` and `tailwind-merge` installed, the file cannot be written correctly.
- **Fix:** `npm install clsx tailwind-merge` and wrote the canonical shadcn `cn` implementation. shadcn init in Task 2 later overwrote the file with a cosmetically identical version (same semantics).
- **Files modified:** `package.json`, `package-lock.json`, `src/lib/utils.ts`
- **Verification:** `grep -q "export function cn" src/lib/utils.ts` passes; build passes at Task 1.
- **Committed in:** `38b3596` (Task 1 commit)

**3. [Rule 3 - Blocking] `prisma` moved from dependencies to devDependencies**
- **Found during:** Task 1 (post-install audit)
- **Issue:** `npm install prisma @prisma/client ...` put both packages under `dependencies`. Plan acceptance requires `prisma` as a `devDependency` (CLI tool only needed at build/seed time, not runtime).
- **Fix:** `npm uninstall prisma` then `npm install --save-dev prisma tsx @types/node`.
- **Files modified:** `package.json`, `package-lock.json`
- **Verification:** `package.json` `devDependencies` now contains `prisma`, `tsx`, `@types/node`; `dependencies` contains `@prisma/client` only.
- **Committed in:** `38b3596` (Task 1 commit)

---

**Total deviations:** 3 auto-fixed (all Rule 3 blocking issues — none changed plan scope).
**Impact on plan:** All three were pre-existing scaffold artifacts that would have silently broken acceptance criteria. No scope creep; plan goals unchanged.

## Issues Encountered

- **`npm run build` TypeScript error on `src/lib/db.ts`**: After Task 3, `npm run build` fails with `Module '"@prisma/client"' has no exported member 'PrismaClient'`. This is **explicitly expected and acknowledged by the plan**: "This file will fail to typecheck until Plan 02 runs `prisma generate`. That is expected. Do NOT add stub types." Plan success criteria also states "Prisma types will arrive in Plan 02". Task 3 automated verification does not include `npm run build`, only file/grep checks — all pass. `npm run dev` still serves the landing page correctly (curl verified).
- **shadcn CLI auto-committed during init**: shadcn's CLI ran `git commit` unprompted with message "initial commit" after its init step, bundling orchestrator planning files into the commit. Resolved via `git reset --soft HEAD~1`, unstaging planning files, then recommitting under Task 2's proper message.

## User Setup Required

Per plan `<user_setup>`, the user must populate `.env.local` with real credentials before Plan 04 (seed script) runs:

- **Neon**: create a Neon project at https://console.neon.tech/app/projects, copy pooled connection string → `DATABASE_URL`
- **Anthropic**: create an API key at https://console.anthropic.com/settings/keys (≥$5 credit) → `ANTHROPIC_API_KEY`
- `ANTHROPIC_MODEL="claude-sonnet-4-6"` stays as-is

`npm run build` will remain TS-broken until Plan 02 adds `schema.prisma` and runs `prisma generate`; `npm run dev` works today.

## Next Phase Readiness

- Plan 02 (Prisma schema) can drop `schema.prisma` into `prisma/` and run `npx prisma generate` — `src/lib/db.ts` is ready to import the generated client.
- Plan 03 (constants.ts) has `src/lib/` established; just adds a new file.
- Plan 04 (fixture generation) has `src/lib/ai.ts` ready — just needs `ANTHROPIC_API_KEY` set in `.env.local`.
- Plans 2-4 (List, Dashboard, Insight pages) have all 17 shadcn components plus `<Toaster />` — no more component installs blocking UI work.
- **Known blocker for downstream:** `npm run build` does not pass until Plan 02 runs `prisma generate`. This is planned and documented.

## Self-Check: PASSED

All declared files exist:
- `package.json`, `tsconfig.json`, `next.config.ts`, `.gitignore`, `.env.example`, `.env.local`, `components.json` — FOUND
- `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css` — FOUND
- `src/lib/utils.ts`, `src/lib/db.ts`, `src/lib/ai.ts` — FOUND
- All 17 `src/components/ui/*.tsx` files — FOUND (verified count = 17)
- `prisma/.gitkeep` — FOUND

All declared commits exist on main:
- `38b3596` (Task 1) — FOUND
- `e6e9e57` (Task 2) — FOUND
- `890a80c` (Task 3) — FOUND

---
*Phase: 01-foundation-seed-data*
*Plan: 01*
*Completed: 2026-04-17*
