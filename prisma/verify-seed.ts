// 只读验证脚本：跑一遍 Plan 01-05 要求的 integrity / distribution / cross-rule SQL。
// 使用方式: npx tsx prisma/verify-seed.ts
// 注意：这是一次性诊断脚本，不会被 tsc 作为应用代码打包；Plan 05 完成后可保留作为回归工具。

import { config } from "dotenv";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

config({ path: ".env.local" });

const connectionString = process.env.DATABASE_URL!;
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter, log: ["error"] });

type CountRow = { count: bigint };

async function q<T>(sql: string): Promise<T[]> {
  return prisma.$queryRawUnsafe<T[]>(sql);
}

async function main() {
  const checks: { name: string; value: unknown; ok: boolean }[] = [];

  const feedbackCount = await q<CountRow>("SELECT COUNT(*)::bigint AS count FROM feedback");
  checks.push({
    name: "feedback count = 150",
    value: Number(feedbackCount[0]!.count),
    ok: Number(feedbackCount[0]!.count) === 150,
  });

  const enrichmentCount = await q<CountRow>(
    "SELECT COUNT(*)::bigint AS count FROM ai_enrichment",
  );
  checks.push({
    name: "ai_enrichment count = 150",
    value: Number(enrichmentCount[0]!.count),
    ok: Number(enrichmentCount[0]!.count) === 150,
  });

  const orphans = await q<CountRow>(
    `SELECT COUNT(*)::bigint AS count FROM feedback f
     LEFT JOIN ai_enrichment e ON e.feedback_id = f.id
     WHERE e.id IS NULL`,
  );
  checks.push({
    name: "orphan feedback (no enrichment) = 0",
    value: Number(orphans[0]!.count),
    ok: Number(orphans[0]!.count) === 0,
  });

  const govViolations = await q<CountRow>(
    `SELECT COUNT(*)::bigint AS count
     FROM feedback f JOIN ai_enrichment e ON e.feedback_id = f.id
     WHERE f.feedback_source = 'gov_complaint' AND e.sentiment <> 'negative'`,
  );
  checks.push({
    name: "gov_complaint cross-rule violations = 0",
    value: Number(govViolations[0]!.count),
    ok: Number(govViolations[0]!.count) === 0,
  });

  const sysViolations = await q<CountRow>(
    `SELECT COUNT(*)::bigint AS count FROM ai_enrichment
     WHERE category = 'system_issue' AND severity NOT IN ('high','critical')`,
  );
  checks.push({
    name: "system_issue cross-rule violations = 0",
    value: Number(sysViolations[0]!.count),
    ok: Number(sysViolations[0]!.count) === 0,
  });

  const posViolations = await q<CountRow>(
    `SELECT COUNT(*)::bigint AS count
     FROM feedback f JOIN ai_enrichment e ON e.feedback_id = f.id
     WHERE e.category = 'positive_general' AND f.rating NOT IN (4, 5)`,
  );
  checks.push({
    name: "positive_general cross-rule violations = 0",
    value: Number(posViolations[0]!.count),
    ok: Number(posViolations[0]!.count) === 0,
  });

  const ratingDist = await q<{ rating: number; count: bigint }>(
    "SELECT rating, COUNT(*)::bigint AS count FROM feedback GROUP BY rating ORDER BY rating",
  );
  const cityDist = await q<{ city: string; count: bigint }>(
    "SELECT city, COUNT(*)::bigint AS count FROM feedback GROUP BY city",
  );
  const channelDist = await q<{ feedback_source: string; count: bigint }>(
    "SELECT feedback_source, COUNT(*)::bigint AS count FROM feedback GROUP BY feedback_source",
  );

  const ratingMap = Object.fromEntries(
    ratingDist.map((r) => [r.rating, Number(r.count)]),
  );
  const TARGETS = { 1: 17, 2: 27, 3: 38, 4: 30, 5: 38 };
  const ratingWithinTolerance = Object.entries(TARGETS).every(
    ([r, target]) =>
      Math.abs((ratingMap[Number(r)] ?? 0) - target) <= 2,
  );
  checks.push({
    name: "rating distribution within ±2 of targets",
    value: ratingMap,
    ok: ratingWithinTolerance,
  });

  checks.push({
    name: "all 4 cities present",
    value: cityDist.map((c) => `${c.city}=${Number(c.count)}`),
    ok: cityDist.length === 4 && cityDist.every((c) => Number(c.count) > 0),
  });

  checks.push({
    name: "all 4 channels present",
    value: channelDist.map((c) => `${c.feedback_source}=${Number(c.count)}`),
    ok:
      channelDist.length === 4 &&
      channelDist.every((c) => Number(c.count) > 0),
  });

  let allOk = true;
  for (const c of checks) {
    const mark = c.ok ? "✓" : "✗";
    console.log(`${mark} ${c.name} → ${JSON.stringify(c.value)}`);
    if (!c.ok) allOk = false;
  }
  console.log(allOk ? "\n[verify] ALL CHECKS PASSED" : "\n[verify] FAILURES ABOVE");
  process.exit(allOk ? 0 : 1);
}

main().finally(() => prisma.$disconnect());
