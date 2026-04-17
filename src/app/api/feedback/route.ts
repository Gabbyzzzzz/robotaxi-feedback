/**
 * GET /api/feedback — 分页 + 筛选 + 排序的反馈列表，带 AIEnrichment 关联数据。
 * URL search params 合约（D-10）：rating, city, channel, category, severity（逗号分隔），
 * route（字符串包含匹配），dateFrom, dateTo（ISO yyyy-mm-dd），page, pageSize, sort。
 * D-11：UI 从客户端调用此接口；响应是 /feedback 页面的唯一数据来源。
 */

import { NextRequest, NextResponse } from "next/server";
import type { Prisma, Feedback, AIEnrichment } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  ALL_CATEGORY_VALUES,
  ALL_SEVERITY_VALUES,
  ALL_FEEDBACK_SOURCE_VALUES,
  CITY_ORDER,
} from "@/lib/constants";
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  FEEDBACK_SORT_VALUES,
  type FeedbackListItem,
  type FeedbackListResponse,
  type FeedbackSortKey,
} from "@/types/feedback";

/** 将逗号分隔字符串拆分为字符串数组，过滤空值 */
function parseList(raw: string | null): string[] {
  if (!raw) return [];
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}

/** 解析整数列表，只保留 allowed 集合内的值 */
function parseIntList(raw: string | null, allowed: number[]): number[] {
  return parseList(raw)
    .map((s) => Number.parseInt(s, 10))
    .filter((n) => Number.isFinite(n) && allowed.includes(n));
}

/** 解析枚举列表，只保留 allowed 集合内的值（避免注入 / 静默丢弃非法值） */
function parseEnumList<T extends string>(raw: string | null, allowed: readonly T[]): T[] {
  const allowedSet = new Set<string>(allowed);
  return parseList(raw).filter((v): v is T => allowedSet.has(v));
}

/** 解析排序参数，非法值静默降级为默认值 tripDate_desc */
function parseSort(raw: string | null): FeedbackSortKey {
  if (raw && (FEEDBACK_SORT_VALUES as readonly string[]).includes(raw)) {
    return raw as FeedbackSortKey;
  }
  if (raw) {
    console.warn(`[GET /api/feedback] 非法 sort 参数: "${raw}"，降级为 tripDate_desc`);
  }
  return "tripDate_desc";
}

/** 将排序 key 转换为 Prisma orderBy 子句 */
function buildOrderBy(sort: FeedbackSortKey): Prisma.FeedbackOrderByWithRelationInput[] {
  switch (sort) {
    case "tripDate_asc":  return [{ tripDate: "asc" }];
    case "rating_desc":   return [{ rating: "desc" }, { tripDate: "desc" }];
    case "rating_asc":    return [{ rating: "asc" }, { tripDate: "desc" }];
    case "tripDate_desc":
    default:              return [{ tripDate: "desc" }];
  }
}

/** Prisma feedback 行（含 enrichment 关联） */
type FeedbackWithEnrichment = Feedback & { enrichment: AIEnrichment | null };

/** 将 Prisma 查询结果行转换为 API 响应格式的 FeedbackListItem */
function toItem(row: FeedbackWithEnrichment): FeedbackListItem {
  return {
    id: row.id,
    passengerId: row.passengerId,
    tripId: row.tripId,
    vehicleId: row.vehicleId,
    city: row.city,
    route: row.route,
    rating: row.rating,
    feedbackText: row.feedbackText,
    feedbackSource: row.feedbackSource,
    tripDate: row.tripDate.toISOString(),
    tripDuration: row.tripDuration,
    tripDistance: row.tripDistance,
    timeOfDay: row.timeOfDay,
    weather: row.weather,
    isFirstRide: row.isFirstRide,
    createdAt: row.createdAt.toISOString(),
    status: row.status,
    enrichment: row.enrichment
      ? {
          category:     row.enrichment.category,
          sentiment:    row.enrichment.sentiment,
          severity:     row.enrichment.severity,
          issueTags:    row.enrichment.issueTags,
          confidence:   row.enrichment.confidence,
          modelVersion: row.enrichment.modelVersion,
          processedAt:  row.enrichment.processedAt.toISOString(),
        }
      : null,
  };
}

export async function GET(request: NextRequest): Promise<NextResponse<FeedbackListResponse>> {
  const sp = request.nextUrl.searchParams;

  // 分页参数解析（pageSize 上限 100 防止 DoS）
  const page = Math.max(1, Number.parseInt(sp.get("page") ?? "1", 10) || 1);
  const pageSizeRaw = Number.parseInt(sp.get("pageSize") ?? String(DEFAULT_PAGE_SIZE), 10) || DEFAULT_PAGE_SIZE;
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, pageSizeRaw));

  // 筛选参数解析（非法值静默丢弃）
  const rating   = parseIntList(sp.get("rating"), [1, 2, 3, 4, 5]);
  const city     = parseEnumList(sp.get("city"), CITY_ORDER);
  const channel  = parseEnumList(sp.get("channel"), ALL_FEEDBACK_SOURCE_VALUES);
  const category = parseEnumList(sp.get("category"), ALL_CATEGORY_VALUES);
  const severity = parseEnumList(sp.get("severity"), ALL_SEVERITY_VALUES);
  const route    = (sp.get("route") ?? "").trim();
  const dateFrom = sp.get("dateFrom");
  const dateTo   = sp.get("dateTo");
  const sort     = parseSort(sp.get("sort"));

  // 构建 Prisma where 条件
  const where: Prisma.FeedbackWhereInput = {};
  if (rating.length)   where.rating = { in: rating };
  if (city.length)     where.city = { in: city };
  if (channel.length)  where.feedbackSource = { in: channel };
  if (route)           where.route = { contains: route, mode: "insensitive" };
  if (dateFrom || dateTo) {
    const tripDateFilter: { gte?: Date; lte?: Date } = {};
    if (dateFrom) tripDateFilter.gte = new Date(dateFrom);
    // dateTo 包含当天末尾（+24h-1ms）
    if (dateTo)   tripDateFilter.lte = new Date(new Date(dateTo).getTime() + 24 * 60 * 60 * 1000 - 1);
    where.tripDate = tripDateFilter;
  }
  if (category.length || severity.length) {
    where.enrichment = {
      is: {
        ...(category.length ? { category: { in: category } } : {}),
        ...(severity.length ? { severity: { in: severity } } : {}),
      },
    };
  }

  try {
    // 并行取 total 和分页行（避免 pooler 事务模式限制）
    const [total, rows] = await Promise.all([
      prisma.feedback.count({ where }),
      prisma.feedback.findMany({
        where,
        orderBy: buildOrderBy(sort),
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { enrichment: true },
      }),
    ]);

    const items = rows.map(toItem);
    const totalPages = total === 0 ? 0 : Math.ceil(total / pageSize);

    return NextResponse.json({ items, total, page, pageSize, totalPages });
  } catch (err) {
    console.error("[GET /api/feedback] DB error:", err);
    return NextResponse.json(
      { error: "数据库查询失败，请重试" },
      { status: 500 },
    ) as unknown as NextResponse<FeedbackListResponse>;
  }
}
