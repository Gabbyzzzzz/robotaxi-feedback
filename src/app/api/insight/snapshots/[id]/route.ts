/**
 * GET /api/insight/snapshots/[id]
 * 按 id 返回完整快照内容，用于下拉切换时重新渲染整个页面（D-03）。
 * summary / suggestions 在 DB 里是 JSON 字符串，需在这里反序列化。
 */
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import type { LoadedInsight, PerIssueAnalysis, Recommendation } from "@/types/insight";
import type { TopIssueItem } from "@/types/dashboard";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface RouteContext { params: Promise<{ id: string }> }

export async function GET(
  _req: Request,
  ctx: RouteContext,
): Promise<NextResponse<LoadedInsight | { error: string }>> {
  const { id } = await ctx.params;
  try {
    const row = await prisma.insightSnapshot.findUnique({ where: { id } });
    if (!row) {
      return NextResponse.json({ error: "快照不存在" }, { status: 404 });
    }
    const summaryBlob = JSON.parse(row.summary) as { overallSummary: string; perIssue: PerIssueAnalysis[] };
    const recommendations = JSON.parse(row.suggestions) as Recommendation[];
    const topIssues = Array.isArray(row.topIssues)
      ? (row.topIssues as unknown as TopIssueItem[])
      : [];
    const payload: LoadedInsight = {
      snapshotId: row.id,
      generatedAt: row.generatedAt.toISOString(),
      modelVersion: row.modelVersion,
      topIssues,
      overallSummary: summaryBlob.overallSummary,
      perIssue: summaryBlob.perIssue,
      recommendations,
    };
    return NextResponse.json(payload);
  } catch (err) {
    console.error(`[GET /api/insight/snapshots/${id}]`, err);
    return NextResponse.json({ error: "加载快照失败" }, { status: 500 });
  }
}
