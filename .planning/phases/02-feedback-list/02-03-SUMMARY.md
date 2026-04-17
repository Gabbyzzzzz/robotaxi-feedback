---
phase: 02-feedback-list
plan: 03
status: complete
completed_at: "2026-04-17"
tasks_completed: 2
files_changed: 5
---

# Plan 02-03 Summary — Detail Sheet + SiteNav + Bug Fixes

## What Was Built

**Task 1 (automated):**
- `src/app/feedback/feedback-detail-sheet.tsx` — right-side Sheet (40vw, D-08/D-09) showing every Feedback + AIEnrichment field: header (rating + date + city + channel), full text, AI 标注 (category/severity/sentiment badges + issueTags + confidence + modelVersion + processedAt), 行程信息 (route/timeOfDay/weather/isFirstRide/duration/distance/IDs/status)
- `src/app/feedback/feedback-list-client.tsx` — updated to own `selectedItem` + `sheetOpen` state; `handleRowClick` wires table → sheet
- `src/components/site-nav.tsx` — persistent top nav with links to /, /feedback, /insight
- `src/app/layout.tsx` — mounts `<SiteNav />` above `{children}`

**Task 2 (human UAT + bug fixes triggered by UAT):**
- `src/app/api/feedback/route.ts` — replaced `$transaction` with `Promise.all` to fix Neon pooler 500 errors; added try/catch
- `src/app/feedback/use-feedback-query.ts` — auto-retry once (800ms) on non-OK response
- `src/app/feedback/filter-bar.tsx` — removed sort Select; placeholder text shows dimension label (城市/渠道/问题类型/严重度); explicit label in trigger prevents English leakage
- `src/app/feedback/feedback-table.tsx` — sort moved to column headers (评分, 日期) with lucide ArrowUpDown/ArrowUp/ArrowDown icons in DiDi orange when active

## Verification
- `npx tsc --noEmit` exits 0
- `npm run build` exits 0 (all routes compile)
- 69 Vitest tests pass
- Manual UAT confirmed: filters, sort, pagination, detail sheet, top nav all working against live 150-row Neon DB
