/**
 * POST /api/admin/classify
 * 触发批量 AI 分类流水线（D-12 的第二个入口，等价于 `npm run classify`）。
 *
 * - 默认 overwriteSeed=true — 覆盖 Phase 1 seed 的合成标注
 * - maxDuration=60 以避免 Vercel hobby 15s / Pro 默认 15s 超时（20-40s 的 Claude 调用）
 * - 不做鉴权：内部工具，按 CLAUDE.md 约定
 */
import { NextResponse } from "next/server";
import { classifyMissing } from "@/lib/ai";

export const maxDuration = 60;
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST() {
  try {
    const { processed } = await classifyMissing({ overwriteSeed: true });
    return NextResponse.json({ processed });
  } catch (err) {
    console.error("[POST /api/admin/classify]", err);
    const message = err instanceof Error ? err.message : "分类失败，请查看服务器日志";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
