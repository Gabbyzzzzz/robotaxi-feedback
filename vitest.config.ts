import { defineConfig } from "vitest/config";
import path from "node:path";

// Vitest 配置：运行 src/**/*.test.ts(x) 以及 prisma/**/*.test.ts 下的单元测试。
// alias 与 tsconfig.json 的 paths 保持一致，以便测试文件中 import "@/lib/xxx" 正常工作。
export default defineConfig({
  test: {
    environment: "node",
    include: [
      "src/**/*.test.ts",
      "src/**/*.test.tsx",
      "prisma/**/*.test.ts",
    ],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
