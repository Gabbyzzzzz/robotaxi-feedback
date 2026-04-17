/**
 * Dashboard API contract — shared between src/app/api/dashboard/* routes
 * and src/app/page.tsx (Plan 02). Keep free of runtime Prisma imports.
 */
import type { Category, TimeOfDay } from "@prisma/client";
import type { CategoryGroup } from "@/lib/constants";

// ---- /api/dashboard/metrics ----
export interface MetricsResponse {
  totalCount: number;       // all Feedback rows
  avgRating: number;        // average of rating, 0 if total=0
  positiveRate: number;     // share of rating in [4,5], 0..1
  negativeRate: number;     // share of rating in [1,2], 0..1
}

// ---- /api/dashboard/trend ----
export interface TrendPoint {
  date: string;             // ISO yyyy-mm-dd (UTC day)
  count: number;            // number of Feedback rows whose tripDate falls in this day
  avgRating: number;        // 0 if count=0
}
export interface TrendResponse {
  points: TrendPoint[];     // oldest → newest, exactly 90 entries
  windowDays: 90;
}

// ---- /api/dashboard/distributions ----
export interface DistributionBucket {
  key: string;              // e.g. category value, city name, route string, timeOfDay enum
  label: string;            // Chinese display label via getLabel(); equals key for city/route
  count: number;
}
export interface DistributionsResponse {
  byCategory: DistributionBucket[];   // sorted by count desc; one bucket per distinct category present
  byCity:     DistributionBucket[];   // sorted by count desc
  byRoute:    DistributionBucket[];   // top 10 routes by count, desc
  byTimeOfDay: DistributionBucket[];  // fixed order: morning_peak, daytime, evening_peak, night
}

// ---- /api/dashboard/top-issues ----
export interface TopIssueItem {
  category: Category;        // e.g. "driving_comfort"
  categoryLabel: string;     // getLabel(CATEGORY_LABELS, category)
  group: CategoryGroup;      // safety | functional | experience
  frequency: number;         // total feedback rows with this category
  negativeCount: number;     // rows where rating <= 2 within this category
  negativeRatio: number;     // negativeCount / frequency, 0 if frequency=0
  impactScore: number;       // frequency × categoryWeight × negativeRatio, 2 decimals
}
export interface TopIssuesResponse {
  items: TopIssueItem[];     // top 5 by impactScore desc; fewer if <5 categories present
  limit: 5;
}

// Re-export CategoryGroup for UI convenience
export type { CategoryGroup };

// 消除 TypeScript 未使用 import 警告：TimeOfDay 在 DistributionBucket.key 中作为运行时值使用
// 但类型层面通过 key: string 描述，此处显式保留以备将来收窄类型时使用
type _TimeOfDay = TimeOfDay;
export type { _TimeOfDay as TimeOfDay };
