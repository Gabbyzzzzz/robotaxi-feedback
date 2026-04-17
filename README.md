# Robotaxi 乘客反馈管理平台

> 面向滴滴自动驾驶运营/PM 团队的内部分析工具，通过 AI 将原始乘客反馈转化为可优先级排序的问题清单。

**线上地址**: [https://robotaxi-feedback-ten.vercel.app](https://robotaxi-feedback-ten.vercel.app)

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 框架 | Next.js 15 (App Router, TypeScript) |
| UI | Tailwind CSS + shadcn/ui + Recharts |
| ORM | Prisma |
| 数据库 | PostgreSQL (Neon Serverless) |
| AI | Claude API (claude-sonnet-4-6) |
| 部署 | Vercel |

---

## 功能模块

### 数据仪表盘 `/`
核心指标卡（总反馈数、平均评分、低分占比、AI 处理率）、评分趋势折线图、渠道/城市/问题分类分布图，以及 Top Issues 快速预览。

### 反馈列表 `/feedback`
支持多维筛选（城市、渠道、评分、问题分类、严重程度）的分页列表，点击任意条目展开详情抽屉，显示 AI 标注结果。

### AI 智能分析 `/insight`
基于当前快照生成 Top Issues 聚合排名（含 Impact Score）、全局 AI 摘要和产品改进建议，支持多版本快照对比。

---

## 本地运行

```bash
# 1. 克隆仓库
git clone https://github.com/your-username/robotaxi-feedback.git
cd robotaxi-feedback

# 2. 安装依赖
npm install

# 3. 配置环境变量
cp .env.example .env.local
# 编辑 .env.local，填入 DATABASE_URL 和 ANTHROPIC_API_KEY

# 4. 初始化数据库
npx prisma migrate dev

# 5. 生成模拟反馈文本（调用 AI，需要 API Key）
npm run seed:texts

# 6. 写入模拟数据
npm run seed

# 7. 启动开发服务器
npm run dev
```

访问 [http://localhost:3000](http://localhost:3000)

### .env.local 配置项

```env
DATABASE_URL="postgresql://..."
ANTHROPIC_API_KEY="sk-ant-..."
```

---

## 项目结构

```
robotaxi-feedback/
├── prisma/
│   ├── schema.prisma        # 数据库模型（Feedback / AIEnrichment / InsightSnapshot）
│   └── seed.ts              # 模拟数据生成脚本
├── src/
│   ├── app/
│   │   ├── page.tsx         # 数据仪表盘
│   │   ├── feedback/        # 反馈列表页
│   │   ├── insight/         # AI 智能分析页
│   │   └── api/             # API Routes
│   ├── components/          # 可复用 UI 组件
│   ├── lib/
│   │   ├── ai.ts            # Claude API 封装
│   │   └── constants.ts     # 枚举值 → 中文标签映射
│   └── types/               # TypeScript 类型定义
└── docs/                    # 产品文档与数据设计
```

---

## 截图

> Dashboard 仪表盘

![Dashboard](docs/screenshots/dashboard.png)

> 反馈列表 + 详情抽屉

![Feedback List](docs/screenshots/feedback-list.png)

> AI 智能分析

![AI Insight](docs/screenshots/insight.png)
