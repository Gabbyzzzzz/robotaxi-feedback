/**
 * GET /api/insight/top-issues?limit=5
 * 返回按 Impact Score 排序的 Top Issues（INSG-01）。
 * 与 /api/dashboard/top-issues 共用 rankTopIssues()，但允许自定义 limit（默认 5）。
 */
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { rankTopIssues, type RawGroupedIssue } from "@/app/api/dashboard/dashboard-query";
import type { TopIssueItem } from "@/types/dashboard";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request): Promise<NextResponse<{ items: TopIssueItem[]; limit: number } | { error: string }>> {
  try {
    const url = new URL(req.url);
    const parsedLimit = Number.parseInt(url.searchParams.get("limit") ?? "5", 10);
    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 && parsedLimit <= 20 ? parsedLimit : 5;

    const [freq, neg] = await Promise.all([
      prisma.aIEnrichment.groupBy({ by: ["category"], _count: { _all: true } }),
      prisma.aIEnrichment.groupBy({
        by: ["category"],
        _count: { _all: true },
        where: { feedback: { rating: { in: [1, 2] } } },
      }),
    ]);
    const negMap = new Map(neg.map((r) => [r.category, r._count._all]));
    const rows: RawGroupedIssue[] = freq.map((r) => ({
      category: r.category,
      frequency: r._count._all,
      negativeCount: negMap.get(r.category) ?? 0,
    }));
    const items = rankTopIssues(rows, limit);
    return NextResponse.json({ items, limit });
  } catch (err) {
    console.error("[GET /api/insight/top-issues]", err);
    return NextResponse.json({ error: "加载 Top Issues 失败" }, { status: 500 });
  }
}
