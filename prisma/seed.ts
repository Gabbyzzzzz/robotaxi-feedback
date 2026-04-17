// prisma/seed.ts
// 入口：读 fixtures → 组装 150 Feedback + 150 AIEnrichment → 事务写入 Neon。
// 幂等策略：先 deleteMany 清空两表，再用 createMany 批量插入。
// 纯 DB 工作，无 AI 调用（文本与分布均来自 Plan 04 fixture）。
// 触发方式：`npx prisma db seed`（见 prisma.config.ts → migrations.seed）。

import { config } from "dotenv";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { buildFeedbackRow, buildEnrichment, type Slot } from "./seed-helpers";

config({ path: ".env.local" });

// __dirname 在 ESM 下不存在；通过 import.meta.url 自行派生。
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const FIXTURES_DIR = path.join(__dirname, "fixtures");
const DISTRIBUTION_PATH = path.join(FIXTURES_DIR, "distribution-plan.json");
const TEXTS_PATH = path.join(FIXTURES_DIR, "feedback-texts.json");

// Prisma 7 的 "client" engine 必须通过 driver adapter 连接；
// 这里与 src/lib/db.ts 使用同一个 PrismaPg adapter。
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error(
    "[seed] DATABASE_URL 未设置。请确认 .env.local 存在并已填入真实 Neon 连接串。",
  );
}
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter, log: ["error"] });

async function main() {
  console.log("[seed] loading fixtures …");
  const slots: Slot[] = JSON.parse(readFileSync(DISTRIBUTION_PATH, "utf8"));
  const texts: Record<string, string> = JSON.parse(
    readFileSync(TEXTS_PATH, "utf8"),
  );

  if (slots.length !== 150) {
    throw new Error(`[seed] expected 150 slots, got ${slots.length}`);
  }
  for (const s of slots) {
    if (!texts[s.slotId]) {
      throw new Error(`[seed] missing text for ${s.slotId}`);
    }
  }

  console.log("[seed] building rows …");
  const feedbackRows = slots.map((s) => buildFeedbackRow(s, texts[s.slotId]!));
  const enrichmentRows = slots.map((s, i) =>
    buildEnrichment(s, feedbackRows[i]!.id),
  );

  console.log("[seed] truncating tables (idempotent reseed) …");
  // AIEnrichment 先删（它的 feedbackId FK 指向 Feedback.id；onDelete Cascade，
  // 显式顺序只是为了日志清晰与可追溯）。
  await prisma.aIEnrichment.deleteMany({});
  await prisma.feedback.deleteMany({});

  console.log(
    "[seed] inserting 150 feedback + 150 enrichment in a transaction …",
  );
  await prisma.$transaction([
    prisma.feedback.createMany({ data: feedbackRows }),
    prisma.aIEnrichment.createMany({ data: enrichmentRows }),
  ]);

  // 写入后快速自检
  const fCount = await prisma.feedback.count();
  const eCount = await prisma.aIEnrichment.count();
  console.log(`[seed] done: feedback=${fCount}, enrichment=${eCount}`);
  if (fCount !== 150 || eCount !== 150) {
    throw new Error(
      `[seed] post-insert count mismatch (feedback=${fCount}, enrichment=${eCount})`,
    );
  }

  // 分布统计（控制台可人工核对，CI 不依赖）
  const byRating = await prisma.feedback.groupBy({
    by: ["rating"],
    _count: true,
    orderBy: { rating: "asc" },
  });
  const byCity = await prisma.feedback.groupBy({
    by: ["city"],
    _count: true,
  });
  const byChannel = await prisma.feedback.groupBy({
    by: ["feedbackSource"],
    _count: true,
  });
  const byCategory = await prisma.aIEnrichment.groupBy({
    by: ["category"],
    _count: true,
  });
  console.log("[seed] rating distribution:", byRating);
  console.log("[seed] city distribution:", byCity);
  console.log("[seed] channel distribution:", byChannel);
  console.log("[seed] category distribution:", byCategory);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
