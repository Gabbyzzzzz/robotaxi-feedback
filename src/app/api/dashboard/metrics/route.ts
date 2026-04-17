import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { computeMetrics } from "../dashboard-query";
import type { MetricsResponse } from "@/types/dashboard";

export async function GET(): Promise<NextResponse<MetricsResponse | { error: string }>> {
  try {
    const [total, ratingAgg, positive, negative] = await Promise.all([
      prisma.feedback.count(),
      prisma.feedback.aggregate({ _sum: { rating: true } }),
      prisma.feedback.count({ where: { rating: { in: [4, 5] } } }),
      prisma.feedback.count({ where: { rating: { in: [1, 2] } } }),
    ]);
    const sumRating = ratingAgg._sum.rating ?? 0;
    const result = computeMetrics({ total, sumRating, positive, negative });
    return NextResponse.json(result, {
      headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=30" },
    });
  } catch (err) {
    console.error("[GET /api/dashboard/metrics] DB error:", err);
    return NextResponse.json({ error: "数据库查询失败，请重试" }, { status: 500 });
  }
}
