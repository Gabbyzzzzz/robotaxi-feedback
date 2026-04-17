/**
 * POST /api/admin/classify
 * 触发批量 AI 分类流水线（D-12 的第二个入口，等价于 `npm run classify`）。
 *
 * - overwriteSeed=false — HTTP 入口只处理未分类行；完整 seed 覆盖用 `npm run classify`
 * - maxDuration=60；串行批次在 60s 内可处理约 3-5 批（~60-100 条新增行）
 * - 不做鉴权：内部工具，按 CLAUDE.md 约定
 */
import { NextResponse } from "next/server";
import { classifyMissing } from "@/lib/ai";

export const maxDuration = 60;
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST() {
  try {
    const { processed } = await classifyMissing({ overwriteSeed: false });
    return NextResponse.json({ processed });
  } catch (err) {
    console.error("[POST /api/admin/classify]", err);
    const message = err instanceof Error ? err.message : "分类失败，请查看服务器日志";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
