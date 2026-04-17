import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { rankTopIssues, type RawGroupedIssue } from "../dashboard-query";
import type { TopIssuesResponse } from "@/types/dashboard";

export async function GET(): Promise<NextResponse<TopIssuesResponse | { error: string }>> {
  try {
    // frequency = AIEnrichment 中每个 category 的总行数
    // negativeCount = 关联 Feedback.rating <= 2 的行数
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

    const items = rankTopIssues(rows, 5);
    return NextResponse.json({ items, limit: 5 }, {
      headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=30" },
    });
  } catch (err) {
    console.error("[GET /api/dashboard/top-issues] DB error:", err);
    return NextResponse.json({ error: "数据库查询失败，请重试" }, { status: 500 });
  }
}
