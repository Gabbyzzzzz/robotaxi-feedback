# Phase 1: Foundation & Seed Data - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-17
**Phase:** 01-foundation-seed-data
**Areas discussed:** Seed text generation, AIEnrichment seeding, Prisma enum strategy, Next.js scaffolding

---

## Seed Text Generation

| Option | Description | Selected |
|--------|-------------|----------|
| Claude API at seed time | Call Claude API during seeding with distribution rules + §4.9 style guide. ~$0.10-0.20 cost. Authentic varied text. | ✓ |
| Hardcoded template pool | ~30-40 manually written templates, sampled with variation. Zero cost, deterministic. | |

**User's choice:** Claude API at seed time

---

| Option | Description | Selected |
|--------|-------------|----------|
| One batch call — all 150 at once | Single Claude call with all rules. Faster, cheaper, requires reliable structured output. | |
| Multiple smaller calls | Batches of ~20-30. More resilient, easier to inspect partial output. | ✓ |

**User's choice:** Multiple smaller calls (batches of ~25-30)

---

| Option | Description | Selected |
|--------|-------------|----------|
| Save to fixtures file | First run generates and saves to prisma/fixtures/feedback-texts.json. Subsequent runs load from file. | ✓ |
| Always call Claude fresh | Simple, no fixtures file. Every seed run regenerates. | |

**User's choice:** Save to fixtures file

---

## AIEnrichment Seeding

| Option | Description | Selected |
|--------|-------------|----------|
| Deterministic algorithm | Derive category/sentiment/severity from seed metadata (rating, channel, weather, etc.). Fast, free, reproducible. | ✓ |
| Claude API — same seeding pass | Feed each text back to Claude for realistic tags. More authentic but doubles cost/complexity. | |

**User's choice:** Deterministic algorithm

---

| Option | Description | Selected |
|--------|-------------|----------|
| Strictly enforced | Hard rules from §4.8 applied 100% (system_issue always critical, gov_complaint always negative, etc.) | ✓ |
| Probabilistically applied | Each rule has 80-90% probability. Adds noise/realism. | |

**User's choice:** Strictly enforced

---

## Prisma Enum Strategy

| Option | Description | Selected |
|--------|-------------|----------|
| Native Prisma enums | `enum` keyword in schema.prisma. DB-level ENUM types in Postgres. Type-safe, auto-generated TS types. | ✓ |
| String fields + TypeScript unions | String in DB, `type X = 'a' \| 'b'` in TS. Migration-flexible but no DB constraint. | |

**User's choice:** Native Prisma enums

---

## Next.js Scaffolding

| Option | Description | Selected |
|--------|-------------|----------|
| create-next-app with all flags | TypeScript, Tailwind, App Router, ESLint, src/ directory, no Turbopack. | ✓ |
| Manual setup from scratch | Install dependencies individually. More control, much more work. | |

**User's choice:** create-next-app with standard flags

---

| Option | Description | Selected |
|--------|-------------|----------|
| Base only — Button, Badge, Card, Drawer | Install only Phase 1 essentials. Later phases install their own. | |
| Full anticipated set upfront | Install all components likely needed across all 4 phases at once. | ✓ |

**User's choice:** Full anticipated set upfront

---

## Claude's Discretion

- Exact batch size per API call (~25-30 range)
- Specific prompt structure for Claude text generation
- `issue_tags` values (free-form multi-label strings per category)
- `confidence` and `model_version` placeholder values in seed enrichment records
- Exact shadcn/ui component list to install

## Deferred Ideas

None raised during discussion.
