/**
 * Shared aggregation helpers for /api/dashboard/*. Pure functions (no DB) so
 * they can be unit-tested. Each route wires prisma queries to these helpers.
 */
import type { Category } from "@prisma/client";
import type { TrendPoint, TopIssueItem } from "@/types/dashboard";
import { CATEGORY_LABELS, getLabel } from "@/lib/constants";
import { categoryToGroup, categoryWeight } from "@/lib/impact-score";

export function buildTrendWindow(today: Date): string[] {
  // 90 day window ending today (UTC). Returns ISO yyyy-mm-dd, oldest first.
  const out: string[] = [];
  const end = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  for (let i = 89; i >= 0; i--) {
    const d = new Date(end - i * 86400000);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export function fillTrendBuckets(
  window: string[],
  raw: Array<{ date: string; count: number; avgRating: number }>,
): TrendPoint[] {
  const map = new Map(raw.map((r) => [r.date, r]));
  return window.map((date) => {
    const hit = map.get(date);
    return {
      date,
      count: hit?.count ?? 0,
      avgRating: hit?.avgRating ?? 0,
    };
  });
}

export interface MetricsAggInput {
  total: number;
  sumRating: number;
  positive: number;  // rating in {4,5}
  negative: number;  // rating in {1,2}
}
export function computeMetrics(input: MetricsAggInput) {
  const { total, sumRating, positive, negative } = input;
  if (total === 0) return { totalCount: 0, avgRating: 0, positiveRate: 0, negativeRate: 0 };
  return {
    totalCount: total,
    avgRating: Number((sumRating / total).toFixed(2)),
    positiveRate: Number((positive / total).toFixed(4)),
    negativeRate: Number((negative / total).toFixed(4)),
  };
}

export interface RawGroupedIssue {
  category: Category;
  frequency: number;
  negativeCount: number;
}
export function rankTopIssues(rows: RawGroupedIssue[], limit: number): TopIssueItem[] {
  return rows
    .map((r) => {
      const negativeRatio = r.frequency === 0 ? 0 : r.negativeCount / r.frequency;
      const impactScore = r.frequency * categoryWeight(r.category) * negativeRatio;
      return {
        category: r.category,
        categoryLabel: getLabel(CATEGORY_LABELS, r.category),
        group: categoryToGroup(r.category),
        frequency: r.frequency,
        negativeCount: r.negativeCount,
        negativeRatio: Number(negativeRatio.toFixed(4)),
        impactScore: Number(impactScore.toFixed(2)),
      };
    })
    .sort((a, b) =>
      b.impactScore !== a.impactScore ? b.impactScore - a.impactScore : b.frequency - a.frequency,
    )
    .slice(0, limit);
}
