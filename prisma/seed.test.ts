// 单元测试：prisma/seed-helpers.ts 的确定性 + §4.8 交叉规则护栏。
// 覆盖 Plan 01-05 Task 1 的 <acceptance_criteria>。

import { describe, it, expect } from "vitest";
import type { Category } from "@prisma/client";
import { buildFeedbackRow, buildEnrichment, TAG_PALETTE } from "./seed-helpers";

const baseSlot = {
  slotId: "slot-001",
  rating: 5 as const,
  category: "positive_general" as Category,
  city: "广州" as const,
  channel: "app_rating" as const,
  timeOfDay: "daytime" as const,
  weather: "sunny" as const,
  isFirstRide: true,
  sentiment: "positive" as const,
  severity: "low" as const,
  tripDate: "2026-03-01T09:00:00.000Z",
};

describe("buildFeedbackRow", () => {
  it("produces identical output across two calls (deterministic)", () => {
    const a = buildFeedbackRow(baseSlot, "文本A");
    const b = buildFeedbackRow(baseSlot, "文本A");
    expect(a).toEqual(b);
  });

  it("fills every required field", () => {
    const row = buildFeedbackRow(baseSlot, "好评");
    expect(row.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(row.passengerId).toMatch(/^passenger-/);
    expect(row.tripId).toMatch(/^trip-/);
    expect(row.vehicleId).toMatch(/^vehicle-GZ-\d{3}$/);
    expect(row.route).toBeDefined();
    expect(row.rating).toBe(5);
    expect(row.feedbackText).toBe("好评");
    expect(row.feedbackSource).toBe("app_rating");
    expect(row.timeOfDay).toBe("daytime");
    expect(row.weather).toBe("sunny");
    expect(row.isFirstRide).toBe(true);
    expect(row.status).toBe("pending");
    expect(row.tripDuration).toBeGreaterThanOrEqual(10);
    expect(row.tripDuration).toBeLessThanOrEqual(60);
    expect(row.tripDistance).toBeGreaterThanOrEqual(2);
    expect(row.tripDistance).toBeLessThanOrEqual(25);
    expect(row.tripDate).toBeInstanceOf(Date);
    expect(row.createdAt).toBeInstanceOf(Date);
  });

  it("picks vehicle prefix per city (GZ / SH / BJ / WH)", () => {
    const gz = buildFeedbackRow({ ...baseSlot, slotId: "slot-gz" }, "t");
    const sh = buildFeedbackRow(
      { ...baseSlot, slotId: "slot-sh", city: "上海" },
      "t",
    );
    const bj = buildFeedbackRow(
      { ...baseSlot, slotId: "slot-bj", city: "北京" },
      "t",
    );
    const wh = buildFeedbackRow(
      { ...baseSlot, slotId: "slot-wh", city: "武汉" },
      "t",
    );
    expect(gz.vehicleId).toMatch(/^vehicle-GZ-\d{3}$/);
    expect(sh.vehicleId).toMatch(/^vehicle-SH-\d{3}$/);
    expect(bj.vehicleId).toMatch(/^vehicle-BJ-\d{3}$/);
    expect(wh.vehicleId).toMatch(/^vehicle-WH-\d{3}$/);
  });

  it("createdAt is within 24h after tripDate", () => {
    const row = buildFeedbackRow(baseSlot, "t");
    const deltaMs = row.createdAt.getTime() - row.tripDate.getTime();
    expect(deltaMs).toBeGreaterThanOrEqual(0);
    expect(deltaMs).toBeLessThanOrEqual(24 * 3600_000);
  });
});

describe("buildEnrichment", () => {
  it("produces 1-3 issue tags from the category palette", () => {
    const e = buildEnrichment(baseSlot, "feedback-id-1");
    expect(e.issueTags.length).toBeGreaterThanOrEqual(1);
    expect(e.issueTags.length).toBeLessThanOrEqual(3);
    for (const tag of e.issueTags) {
      expect(TAG_PALETTE[baseSlot.category]).toContain(tag);
    }
  });

  it("confidence is in [0.75, 0.98]", () => {
    const e = buildEnrichment(baseSlot, "fid");
    expect(e.confidence).toBeGreaterThanOrEqual(0.75);
    expect(e.confidence).toBeLessThanOrEqual(0.98);
  });

  it("modelVersion is seed-deterministic-v1 (Phase 1 synthetic, not Claude)", () => {
    const e = buildEnrichment(baseSlot, "fid");
    expect(e.modelVersion).toBe("seed-deterministic-v1");
  });

  it("passes through category/sentiment/severity from slot", () => {
    const e = buildEnrichment(baseSlot, "fid");
    expect(e.category).toBe(baseSlot.category);
    expect(e.sentiment).toBe(baseSlot.sentiment);
    expect(e.severity).toBe(baseSlot.severity);
  });

  it("throws when system_issue has severity=low (cross-rule guard)", () => {
    expect(() =>
      buildEnrichment(
        {
          ...baseSlot,
          category: "system_issue",
          severity: "low",
          rating: 1,
          sentiment: "negative",
        },
        "f",
      ),
    ).toThrow(/system_issue/);
  });

  it("throws when gov_complaint has sentiment=positive (cross-rule guard)", () => {
    expect(() =>
      buildEnrichment(
        {
          ...baseSlot,
          channel: "gov_complaint",
          sentiment: "positive",
          rating: 1,
        },
        "f",
      ),
    ).toThrow(/gov_complaint/);
  });

  it("throws when positive_general has rating=2 (cross-rule guard)", () => {
    expect(() =>
      buildEnrichment(
        { ...baseSlot, rating: 2, sentiment: "negative" },
        "f",
      ),
    ).toThrow(/positive_general/);
  });

  it("is deterministic: two calls with same slot produce identical enrichment", () => {
    const a = buildEnrichment(baseSlot, "same-id");
    const b = buildEnrichment(baseSlot, "same-id");
    expect(a).toEqual(b);
  });

  it("extreme ratings (1, 5) produce higher confidence than 3", () => {
    const five = buildEnrichment(baseSlot, "fid-5");
    const three = buildEnrichment(
      {
        ...baseSlot,
        slotId: "slot-003",
        rating: 3,
        category: "driving_comfort",
        sentiment: "neutral",
      },
      "fid-3",
    );
    const one = buildEnrichment(
      {
        ...baseSlot,
        slotId: "slot-1star",
        rating: 1,
        category: "driving_comfort",
        sentiment: "negative",
        severity: "high",
      },
      "fid-1",
    );
    // 极端评分的基线 0.9 高于 3★ 的基线 0.78
    expect(five.confidence).toBeGreaterThan(three.confidence);
    expect(one.confidence).toBeGreaterThan(three.confidence);
  });
});

describe("TAG_PALETTE", () => {
  it("has at least 5 tags for each of the 7 non-'other' categories", () => {
    const cats: Category[] = [
      "pickup_experience",
      "driving_comfort",
      "route_planning",
      "system_issue",
      "cabin_environment",
      "trust_safety",
      "positive_general",
    ];
    for (const c of cats) {
      expect(TAG_PALETTE[c].length).toBeGreaterThanOrEqual(5);
    }
  });

  it("covers all 8 Category enum values as keys", () => {
    const cats: Category[] = [
      "pickup_experience",
      "driving_comfort",
      "route_planning",
      "system_issue",
      "cabin_environment",
      "trust_safety",
      "positive_general",
      "other",
    ];
    for (const c of cats) {
      expect(TAG_PALETTE).toHaveProperty(c);
      expect(Array.isArray(TAG_PALETTE[c])).toBe(true);
    }
  });
});
