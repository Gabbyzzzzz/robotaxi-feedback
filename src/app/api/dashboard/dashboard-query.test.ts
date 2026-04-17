import { describe, it, expect } from "vitest";
import {
  buildTrendWindow,
  fillTrendBuckets,
  computeMetrics,
  rankTopIssues,
  type RawGroupedIssue,
} from "./dashboard-query";

describe("buildTrendWindow", () => {
  it("Test 1: returns exactly 90 ISO dates, oldest first, last entry = today", () => {
    const today = new Date("2026-04-17T00:00:00Z");
    const window = buildTrendWindow(today);
    expect(window).toHaveLength(90);
    expect(window[window.length - 1]).toBe("2026-04-17");
    // oldest first: window[0] should be 89 days before today
    expect(window[0]).toBe("2026-01-18");
    // all entries are unique
    expect(new Set(window).size).toBe(90);
    // all entries match ISO yyyy-mm-dd format
    for (const d of window) {
      expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

describe("fillTrendBuckets", () => {
  const today = new Date("2026-04-17T00:00:00Z");
  const window = buildTrendWindow(today);

  it("Test 2: empty raw → 90 points all zero", () => {
    const points = fillTrendBuckets(window, []);
    expect(points).toHaveLength(90);
    for (const p of points) {
      expect(p.count).toBe(0);
      expect(p.avgRating).toBe(0);
    }
  });

  it("Test 3: one hit on last day → last entry has data, rest are zero", () => {
    const points = fillTrendBuckets(window, [
      { date: "2026-04-17", count: 3, avgRating: 4.5 },
    ]);
    expect(points).toHaveLength(90);
    const last = points[points.length - 1];
    expect(last.date).toBe("2026-04-17");
    expect(last.count).toBe(3);
    expect(last.avgRating).toBe(4.5);
    // all other points should have count=0
    for (const p of points.slice(0, 89)) {
      expect(p.count).toBe(0);
    }
  });
});

describe("computeMetrics", () => {
  it("Test 4: total=0 → no division by zero, all zeros", () => {
    const result = computeMetrics({ total: 0, sumRating: 0, positive: 0, negative: 0 });
    expect(result).toEqual({ totalCount: 0, avgRating: 0, positiveRate: 0, negativeRate: 0 });
  });

  it("Test 5: total=10, sumRating=35, positive=4, negative=3", () => {
    const result = computeMetrics({ total: 10, sumRating: 35, positive: 4, negative: 3 });
    expect(result.totalCount).toBe(10);
    expect(result.avgRating).toBe(3.5);
    expect(result.positiveRate).toBe(0.4);
    expect(result.negativeRate).toBe(0.3);
  });
});

describe("rankTopIssues", () => {
  it("Test 6: returns at most `limit` entries sorted by impactScore desc, ties broken by frequency", () => {
    const rows: RawGroupedIssue[] = [
      { category: "driving_comfort", frequency: 20, negativeCount: 10 }, // score = 20*2*0.5 = 20
      { category: "system_issue", frequency: 5, negativeCount: 5 },       // score = 5*3*1.0 = 15
      { category: "cabin_environment", frequency: 30, negativeCount: 30 }, // score = 30*1*1.0 = 30
      { category: "route_planning", frequency: 10, negativeCount: 5 },    // score = 10*2*0.5 = 10
      { category: "pickup_experience", frequency: 8, negativeCount: 4 },  // score = 8*2*0.5 = 8
      { category: "trust_safety", frequency: 3, negativeCount: 3 },       // score = 3*3*1.0 = 9
    ];
    const result = rankTopIssues(rows, 5);
    expect(result.length).toBeLessThanOrEqual(5);
    expect(result).toHaveLength(5);
    // sorted by impactScore desc
    expect(result[0].impactScore).toBeGreaterThanOrEqual(result[1].impactScore);
    expect(result[1].impactScore).toBeGreaterThanOrEqual(result[2].impactScore);
    expect(result[2].impactScore).toBeGreaterThanOrEqual(result[3].impactScore);
    // first should be cabin_environment with score=30
    expect(result[0].category).toBe("cabin_environment");
    expect(result[0].impactScore).toBe(30);
  });
});
