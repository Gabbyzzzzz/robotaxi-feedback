# CLAUDE.md — Robotaxi 乘客反馈管理平台

## 项目概述

滴滴自动驾驶 Robotaxi 乘客反馈管理平台。内部工具,面向运营/管理层/PM,通过 AI 将乘客反馈折叠成可行动的问题列表。

详细业务理解见 `docs/BUSINESS-UNDERSTANDING.md`，数据设计见 `docs/DATA-SCHEMA.md`。

## 技术栈

- **框架**: Next.js 15 (App Router, TypeScript)
- **UI**: Tailwind CSS + shadcn/ui
- **ORM**: Prisma
- **数据库**: PostgreSQL (Neon serverless)
- **图表**: Recharts
- **AI**: Claude API (claude-sonnet-4-6)
- **部署**: Vercel

## 目录结构

```
robotaxi-feedback/
├── CLAUDE.md
├── docs/                          # 产品文档（不是代码）
│   ├── BUSINESS-UNDERSTANDING.md
│   ├── DATA-SCHEMA.md
│   └── RETROSPECTIVE.md
├── specs/                         # 功能 spec（每个模块一个）
├── prompts/                       # AI 分析的 prompt 设计稿
├── prisma/
│   ├── schema.prisma
│   └── seed.ts                    # 模拟数据生成脚本
├── src/
│   ├── app/                       # Next.js App Router 页面
│   │   ├── page.tsx               # 首页（Dashboard）
│   │   ├── feedback/              # 反馈列表页
│   │   ├── insight/               # AI Insight 页
│   │   └── api/                   # API Routes
│   ├── components/                # 可复用组件
│   ├── lib/                       # 工具函数、AI 调用封装
│   └── types/                     # TypeScript 类型定义
└── public/
```

## 三个页面

1. **Dashboard** (`/`) — 指标卡 + 趋势图 + 分布图 + Top Issues 预览
2. **Feedback List** (`/feedback`) — 分页列表 + 多维筛选 + 详情抽屉
3. **AI Insight** (`/insight`) — Top Issues + Impact Score + AI 摘要 + 产品建议

## 数据库三张表

1. **Feedback** — 原始反馈（写入后不修改）
2. **AIEnrichment** — AI 标注结果（可重算，通过 feedback_id 关联）
3. **InsightSnapshot** — AI 分析快照（每次生成 Insight 时存一份）

详细字段定义见 `docs/DATA-SCHEMA.md`。

## 代码规范

- 使用中文注释,英文变量名
- 数据库字段名、Prisma schema、API 参数统一使用英文
- 前端展示统一使用中文,通过常量映射文件（`src/lib/constants.ts`）将英文 Enum 转为中文 label,不在组件中硬编码中文
- 组件文件使用 PascalCase,工具函数使用 camelCase
- API Routes 统一放在 `src/app/api/` 下,RESTful 风格
- 所有 AI 调用封装在 `src/lib/ai.ts` 中,不散落在组件里
- 环境变量放 `.env.local`,不提交到 Git
- 错误处理:API 层 try-catch + 前端 loading/error 状态

## AI 调用规则

- **自动分类**: 离线批量处理,结果存入 AIEnrichment 表,不做实时调用
- **摘要生成**: 按需触发,基于当前筛选条件下的反馈集合生成
- **产品建议**: 基于 Top Issues 聚合结果生成,和摘要在同一次调用中完成
- API Key 通过环境变量 `ANTHROPIC_API_KEY` 读取,绝不硬编码

## 关键约束

- 不做用户登录/权限管理（内部工具,打开即用）
- 不做反馈回复/工单流转（分析平台,不是工单系统）
- 不做 Dashboard 和 List 的筛选联动（各模块独立可用）
- AI 分类是预处理,不是实时调用（避免延迟和成本）
- `status` 字段预留但不做 UI 交互（为未来扩展准备）

## 开发顺序

1. 项目初始化 + Prisma schema + 数据库连接
2. 模拟数据生成脚本（seed.ts）
3. Feedback List 页面（列表 + 筛选 + 详情）
4. Dashboard 页面（指标卡 + 图表）
5. AI 分析功能（分类 + 摘要 + 建议）
6. AI Insight 页面
7. UI 打磨 + 部署

## 模拟数据要求

- 总量 150 条
- 评分分布: 5分25% / 4分20% / 3分25% / 2分18% / 1分12%
- 覆盖 4 个城市（广州/上海/北京/武汉）
- 覆盖 4 个渠道（app_rating 65% / customer_service 20% / social_media 10% / gov_complaint 5%）
- 反馈文本贴近真实乘车场景,有交叉分布关联（详见 DATA-SCHEMA.md 4.8 节）

<!-- GSD:project-start source:PROJECT.md -->
## Project

**Robotaxi 乘客反馈管理平台**

An internal analytics tool for DiDi Autonomous Driving ops, management, and PM teams. It ingests raw passenger feedback from multiple channels, uses AI to classify and enrich each entry offline, then surfaces actionable issue lists with impact scores and product recommendations. The core job: turn 1,000 raw reviews into a prioritized "fix this first" list.

**Core Value:** AI-powered feedback triage that tells ops and PMs exactly which Robotaxi system problems to fix next — without manual review of individual feedback entries.

### Constraints

- **Tech Stack**: Next.js 15 + Prisma + Neon + Claude API — already decided, not up for re-evaluation
- **AI Cost**: No real-time classification per request — batch offline only to control API cost
- **Scope**: No auth, no ticketing, no real-time multi-channel ingestion — internal demo tool with clean boundaries
- **Data**: 150 simulated feedback entries covering 4 cities, 4 channels, realistic score distribution (5:25%, 4:20%, 3:25%, 2:18%, 1:12%)
- **Language**: Chinese UI labels via constants mapping; English variable names, DB fields, API params; Chinese comments
<!-- GSD:project-end -->

<!-- GSD:stack-start source:STACK.md -->
## Technology Stack

Technology stack not yet documented. Will populate after codebase mapping or first phase.
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:workflow-start source:GSD defaults -->
## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd:quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd:debug` for investigation and bug fixing
- `/gsd:execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->

<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd:profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
