import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { buildTrendWindow, fillTrendBuckets } from "../dashboard-query";
import type { TrendResponse } from "@/types/dashboard";

export async function GET(): Promise<NextResponse<TrendResponse | { error: string }>> {
  try {
    const today = new Date();
    const window = buildTrendWindow(today);
    const start = new Date(window[0] + "T00:00:00.000Z");
    const end = new Date(window[window.length - 1] + "T23:59:59.999Z");

    // 加载窗口内所有行，在 JS 侧按天聚合（150 行，成本极低；避免 $queryRaw）
    const rows = await prisma.feedback.findMany({
      where: { tripDate: { gte: start, lte: end } },
      select: { tripDate: true, rating: true },
    });

    const buckets = new Map<string, { count: number; sum: number }>();
    for (const r of rows) {
      const key = r.tripDate.toISOString().slice(0, 10);
      const b = buckets.get(key) ?? { count: 0, sum: 0 };
      b.count += 1;
      b.sum += r.rating;
      buckets.set(key, b);
    }
    const raw = Array.from(buckets, ([date, b]) => ({
      date,
      count: b.count,
      avgRating: b.count === 0 ? 0 : Number((b.sum / b.count).toFixed(2)),
    }));

    const points = fillTrendBuckets(window, raw);
    return NextResponse.json({ points, windowDays: 90 }, {
      headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=30" },
    });
  } catch (err) {
    console.error("[GET /api/dashboard/trend] DB error:", err);
    return NextResponse.json({ error: "数据库查询失败，请重试" }, { status: 500 });
  }
}
