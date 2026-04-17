// Prisma 7 配置文件
// Prisma 7 将 datasource URL 从 schema.prisma 移到此处，同时承载 migrate / seed 等命令配置。
// 参考: https://pris.ly/d/config-datasource

import path from "node:path";
import dotenv from "dotenv";
import { defineConfig, env } from "@prisma/config";

// 优先加载 .env.local（本地开发），再回退到 .env（CI/部署环境）。
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    // 通过 .env.local 中的 DATABASE_URL 注入 Neon 连接串（含 ?sslmode=require）
    url: env("DATABASE_URL"),
  },
  migrations: {
    // 启用 `npx prisma db seed` 调用 prisma/seed.ts（Plan 05 实现）
    seed: "tsx prisma/seed.ts",
  },
});
