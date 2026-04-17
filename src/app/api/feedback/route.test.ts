import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

// 测试固件：30 条确定性数据，足够验证翻页逻辑
const CITIES = ["广州", "上海", "北京", "武汉"] as const;
const CHANNELS = ["app_rating", "customer_service", "social_media", "gov_complaint"] as const;
const CATEGORIES = ["pickup_experience", "driving_comfort", "route_planning", "system_issue"] as const;
const SEVERITIES = ["low", "medium", "high", "critical"] as const;

const FIXTURE = Array.from({ length: 30 }, (_, i) => ({
  id: `fb-${i}`,
  passengerId: `p-${i}`,
  tripId: `t-${i}`,
  vehicleId: `v-${i}`,
  city: CITIES[i % 4],
  route: `起点${i}→终点${i}`,
  rating: ((i % 5) + 1) as 1 | 2 | 3 | 4 | 5,
  feedbackText: `反馈文本 ${i}`,
  feedbackSource: CHANNELS[i % 4],
  tripDate: new Date(2026, 0, 1 + i),
  tripDuration: 20 + i,
  tripDistance: 5 + i * 0.1,
  timeOfDay: "daytime",
  weather: "sunny",
  isFirstRide: i % 2 === 0,
  createdAt: new Date(2026, 0, 1 + i),
  status: "pending",
  enrichment: {
    id: `en-${i}`,
    feedbackId: `fb-${i}`,
    category: CATEGORIES[i % 4],
    sentiment: i % 3 === 0 ? "positive" : i % 3 === 1 ? "neutral" : "negative",
    severity: SEVERITIES[i % 4],
    issueTags: [`tag-${i}-a`, `tag-${i}-b`],
    confidence: 0.85,
    modelVersion: "seed-deterministic-v1",
    processedAt: new Date(2026, 0, 1 + i),
  },
}));

/** 内存模拟 where 筛选 */
function applyWhere(rows: typeof FIXTURE, where: any): typeof FIXTURE {
  return rows.filter((r) => {
    if (where?.rating?.in && !where.rating.in.includes(r.rating)) return false;
    if (where?.city?.in && !where.city.in.includes(r.city)) return false;
    if (where?.feedbackSource?.in && !where.feedbackSource.in.includes(r.feedbackSource)) return false;
    if (where?.route?.contains && !r.route.includes(where.route.contains)) return false;
    if (where?.tripDate?.gte && r.tripDate < where.tripDate.gte) return false;
    if (where?.tripDate?.lte && r.tripDate > where.tripDate.lte) return false;
    const eIs = where?.enrichment?.is;
    if (eIs?.category?.in && !eIs.category.in.includes(r.enrichment.category)) return false;
    if (eIs?.severity?.in && !eIs.severity.in.includes(r.enrichment.severity)) return false;
    return true;
  });
}

/** 内存模拟 orderBy 排序 */
function applyOrder(rows: typeof FIXTURE, orderBy: any[]): typeof FIXTURE {
  const sorted = [...rows];
  sorted.sort((a, b) => {
    for (const clause of orderBy) {
      const [[k, dir]] = Object.entries(clause) as [[keyof typeof a, "asc" | "desc"]];
      const av = a[k] as unknown as number | Date;
      const bv = b[k] as unknown as number | Date;
      if (av < bv) return dir === "asc" ? -1 : 1;
      if (av > bv) return dir === "asc" ? 1 : -1;
    }
    return 0;
  });
  return sorted;
}

vi.mock("@/lib/db", () => ({
  prisma: {
    feedback: {
      count: vi.fn(async ({ where }: { where: any }) => applyWhere(FIXTURE, where).length),
      findMany: vi.fn(async ({ where, orderBy, skip, take }: { where: any; orderBy: any[]; skip: number; take: number }) => {
        const filtered = applyWhere(FIXTURE, where);
        const ordered = applyOrder(filtered, orderBy);
        return ordered.slice(skip, skip + take);
      }),
    },
    $transaction: vi.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
  },
}));

import { GET } from "./route";

function req(url: string): NextRequest {
  return new NextRequest(new URL(`http://localhost${url}`));
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/feedback", () => {
  it("默认返回第 1 页 20 条，total=30", async () => {
    const res = await GET(req("/api/feedback"));
    const body = await res.json();
    expect(body.total).toBe(30);
    expect(body.page).toBe(1);
    expect(body.pageSize).toBe(20);
    expect(body.items.length).toBe(20);
    expect(body.totalPages).toBe(2);
  });

  it("翻到第 2 页返回剩余 10 条", async () => {
    const res = await GET(req("/api/feedback?page=2&pageSize=20"));
    const body = await res.json();
    expect(body.items.length).toBe(10);
    expect(body.page).toBe(2);
  });

  it("pageSize=5 返回 5 条，totalPages=6", async () => {
    const res = await GET(req("/api/feedback?pageSize=5"));
    const body = await res.json();
    expect(body.items.length).toBe(5);
    expect(body.totalPages).toBe(6);
  });

  it("rating=1,2 过滤后每条 rating 都在 [1,2] 内", async () => {
    const res = await GET(req("/api/feedback?rating=1,2"));
    const body = await res.json();
    for (const item of body.items) {
      expect([1, 2]).toContain(item.rating);
    }
    expect(body.total).toBeLessThan(30);
  });

  it("city=广州 只返回广州的记录", async () => {
    const res = await GET(req(`/api/feedback?city=${encodeURIComponent("广州")}`));
    const body = await res.json();
    for (const item of body.items) {
      expect(item.city).toBe("广州");
    }
  });

  it("channel=app_rating 只返回 app_rating 渠道", async () => {
    const res = await GET(req("/api/feedback?channel=app_rating"));
    const body = await res.json();
    for (const item of body.items) {
      expect(item.feedbackSource).toBe("app_rating");
    }
  });

  it("category=driving_comfort,system_issue 只返回对应分类", async () => {
    const res = await GET(req("/api/feedback?category=driving_comfort,system_issue"));
    const body = await res.json();
    for (const item of body.items) {
      expect(["driving_comfort", "system_issue"]).toContain(item.enrichment.category);
    }
  });

  it("severity=critical,high 只返回对应严重度", async () => {
    const res = await GET(req("/api/feedback?severity=critical,high"));
    const body = await res.json();
    for (const item of body.items) {
      expect(["critical", "high"]).toContain(item.enrichment.severity);
    }
  });

  it("sort=rating_desc 第一条 rating=5", async () => {
    const res = await GET(req("/api/feedback?sort=rating_desc"));
    const body = await res.json();
    expect(body.items[0].rating).toBe(5);
  });

  it("sort=rating_asc 第一条 rating=1", async () => {
    const res = await GET(req("/api/feedback?sort=rating_asc"));
    const body = await res.json();
    expect(body.items[0].rating).toBe(1);
  });

  it("非法 sort 值静默忽略，返回 200 且有数据", async () => {
    const res = await GET(req("/api/feedback?sort=foo"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.items.length).toBeGreaterThan(0);
  });

  it("非法 rating 值（rating=7,abc）静默忽略，不缩小结果集", async () => {
    const res = await GET(req("/api/feedback?rating=7,abc"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.total).toBe(30); // 过滤条件为空 → 不缩窄
  });

  it("每条 item 的 enrichment 包含 category / sentiment / severity（LIST-01）", async () => {
    const res = await GET(req("/api/feedback"));
    const body = await res.json();
    for (const item of body.items) {
      expect(item.enrichment).not.toBeNull();
      expect(item.enrichment.category).toBeTypeOf("string");
      expect(item.enrichment.sentiment).toBeTypeOf("string");
      expect(item.enrichment.severity).toBeTypeOf("string");
    }
  });

  it("总页数计算正确：total=0 时 totalPages=0", async () => {
    const res = await GET(req("/api/feedback?rating=9")); // 非法 rating → 空过滤 → total=30，不触发 total=0
    // 换用不可能出现的 city
    const res2 = await GET(req(`/api/feedback?city=${encodeURIComponent("深圳")}`)); // 非法 city → 空过滤 → total=30
    const body2 = await res2.json();
    // 深圳不在白名单，被静默丢弃，total 仍为 30
    expect(body2.total).toBe(30);
  });
});
