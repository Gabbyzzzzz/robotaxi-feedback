import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  CATEGORY_LABELS,
  TIME_OF_DAY_LABELS,
  TIME_OF_DAY_ORDER,
  getLabel,
} from "@/lib/constants";
import type { DistributionsResponse, DistributionBucket } from "@/types/dashboard";

export async function GET(): Promise<NextResponse<DistributionsResponse | { error: string }>> {
  try {
    const [byCatRaw, byCityRaw, byRouteRaw, byTODRaw] = await Promise.all([
      prisma.aIEnrichment.groupBy({ by: ["category"], _count: { _all: true } }),
      prisma.feedback.groupBy({ by: ["city"], _count: { _all: true } }),
      prisma.feedback.groupBy({
        by: ["route"],
        _count: { _all: true },
        orderBy: { _count: { route: "desc" } },
        take: 10,
      }),
      prisma.feedback.groupBy({ by: ["timeOfDay"], _count: { _all: true } }),
    ]);

    const byCategory: DistributionBucket[] = byCatRaw
      .map((r) => ({
        key: r.category,
        label: getLabel(CATEGORY_LABELS, r.category),
        count: r._count._all,
      }))
      .sort((a, b) => b.count - a.count);

    const byCity: DistributionBucket[] = byCityRaw
      .map((r) => ({ key: r.city, label: r.city, count: r._count._all }))
      .sort((a, b) => b.count - a.count);

    const byRoute: DistributionBucket[] = byRouteRaw.map((r) => ({
      key: r.route,
      label: r.route,
      count: r._count._all,
    }));

    // 时段：按固定顺序输出，确保缺失时段也能显示为 0
    const todMap = new Map(byTODRaw.map((r) => [r.timeOfDay, r._count._all]));
    const byTimeOfDay: DistributionBucket[] = TIME_OF_DAY_ORDER.map((k) => ({
      key: k,
      label: getLabel(TIME_OF_DAY_LABELS, k),
      count: todMap.get(k) ?? 0,
    }));

    return NextResponse.json({ byCategory, byCity, byRoute, byTimeOfDay }, {
      headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=30" },
    });
  } catch (err) {
    console.error("[GET /api/dashboard/distributions] DB error:", err);
    return NextResponse.json({ error: "数据库查询失败，请重试" }, { status: 500 });
  }
}
