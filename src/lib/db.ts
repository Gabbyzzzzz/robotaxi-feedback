// 全局单例 PrismaClient，避免 Next.js 开发环境热重载创建多个连接。
// Prisma 7 的 "client" engine 要求通过 driver adapter 注入连接，
// 这里使用 @prisma/adapter-pg（配合 pg 的连接池）。Neon 支持标准 pg 协议，
// URL 在 .env.local 的 DATABASE_URL 里（含 ?sslmode=require）。

import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrisma(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "[db] DATABASE_URL 未设置。请检查 .env.local / Vercel 环境变量。",
    );
  }
  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrisma();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
