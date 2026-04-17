/**
 * GET /api/insight/snapshots
 * 返回最近 50 条 InsightSnapshot（倒序），供 /insight 的下拉选择器使用。
 * Dropdown 标签格式见 D-09：`YYYY-MM-DD HH:MM · N issues`（由前端格式化）。
 */
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import type { SnapshotListItem } from "@/types/insight";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(): Promise<NextResponse<{ items: SnapshotListItem[] } | { error: string }>> {
  try {
    const rows = await prisma.insightSnapshot.findMany({
      orderBy: { generatedAt: "desc" },
      take: 50,
      select: { id: true, generatedAt: true, modelVersion: true, topIssues: true },
    });
    const items: SnapshotListItem[] = rows.map((r) => ({
      id: r.id,
      generatedAt: r.generatedAt.toISOString(),
      modelVersion: r.modelVersion,
      issueCount: Array.isArray(r.topIssues) ? (r.topIssues as unknown[]).length : 0,
    }));
    return NextResponse.json({ items });
  } catch (err) {
    console.error("[GET /api/insight/snapshots]", err);
    return NextResponse.json({ error: "加载历史快照失败" }, { status: 500 });
  }
}
