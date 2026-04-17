/**
 * CLI entry: `npm run classify`
 * 调用 src/lib/ai.ts 的 classifyMissing()，默认 overwriteSeed=true —
 * 覆盖 Phase 1 seed 里 modelVersion='seed-deterministic-v1' 的合成标注。
 *
 * 用法：
 *   npm run classify
 *   npm run classify -- --no-overwrite-seed
 */
import { config } from "dotenv";
import path from "node:path";

// 优先 .env.local（与 prisma.config.ts 一致）；再回退 .env
config({ path: path.resolve(process.cwd(), ".env.local") });
config({ path: path.resolve(process.cwd(), ".env") });

import { classifyMissing } from "@/lib/ai";

async function main() {
  const overwriteSeed = !process.argv.includes("--no-overwrite-seed");
  console.log(`[classify] starting (overwriteSeed=${overwriteSeed})`);
  const t0 = Date.now();
  const { processed } = await classifyMissing({ overwriteSeed });
  const ms = Date.now() - t0;
  console.log(`[classify] done · processed=${processed} rows in ${ms}ms`);
}

main().catch((err) => {
  console.error("[classify] failed:", err);
  process.exit(1);
});
