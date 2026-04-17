import { describe, it, expect } from "vitest";
import {
  Category,
  Sentiment,
  Severity,
  FeedbackSource,
  TimeOfDay,
  Weather,
  FeedbackStatus,
} from "@prisma/client";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  SENTIMENT_LABELS,
  SEVERITY_LABELS,
  SEVERITY_WEIGHTS,
  FEEDBACK_SOURCE_LABELS,
  TIME_OF_DAY_LABELS,
  WEATHER_LABELS,
  FEEDBACK_STATUS_LABELS,
  SEVERITY_BADGE_CLASS,
  SENTIMENT_BADGE_CLASS,
  getLabel,
} from "./constants";

/**
 * 这些测试是 INFRA-05 的护栏：
 * 只要 schema.prisma 新增了 enum 值，这里就会立刻失败，
 * 提醒开发者补全中文 label。
 */

function expectEveryEnumHasLabel<E extends Record<string, string>>(
  name: string,
  enumObj: E,
  labels: Record<string, string>,
) {
  const values = Object.values(enumObj);
  for (const v of values) {
    expect(labels[v], `${name}.${v} 缺少中文 label`).toBeDefined();
    expect(labels[v].length, `${name}.${v} label 不能为空`).toBeGreaterThan(0);
  }
}

describe("constants: enum label parity", () => {
  it("every Category has a Chinese label", () => {
    expectEveryEnumHasLabel("Category", Category, CATEGORY_LABELS);
  });
  it("every Sentiment has a Chinese label", () => {
    expectEveryEnumHasLabel("Sentiment", Sentiment, SENTIMENT_LABELS);
  });
  it("every Severity has a Chinese label", () => {
    expectEveryEnumHasLabel("Severity", Severity, SEVERITY_LABELS);
  });
  it("every FeedbackSource has a Chinese label", () => {
    expectEveryEnumHasLabel(
      "FeedbackSource",
      FeedbackSource,
      FEEDBACK_SOURCE_LABELS,
    );
  });
  it("every TimeOfDay has a Chinese label", () => {
    expectEveryEnumHasLabel("TimeOfDay", TimeOfDay, TIME_OF_DAY_LABELS);
  });
  it("every Weather has a Chinese label", () => {
    expectEveryEnumHasLabel("Weather", Weather, WEATHER_LABELS);
  });
  it("every FeedbackStatus has a Chinese label", () => {
    expectEveryEnumHasLabel(
      "FeedbackStatus",
      FeedbackStatus,
      FEEDBACK_STATUS_LABELS,
    );
  });
});

describe("constants: Impact Score severity weights", () => {
  it("safety class weights (critical/high) = 3", () => {
    expect(SEVERITY_WEIGHTS.critical).toBe(3);
    expect(SEVERITY_WEIGHTS.high).toBe(3);
  });
  it("functional weight (medium) = 2", () => {
    expect(SEVERITY_WEIGHTS.medium).toBe(2);
  });
  it("experience weight (low) = 1", () => {
    expect(SEVERITY_WEIGHTS.low).toBe(1);
  });
});

describe("constants: getLabel helper", () => {
  it("returns Chinese label for known Category value", () => {
    expect(getLabel(CATEGORY_LABELS, "driving_comfort")).toBe("驾驶平稳度");
  });
  it("returns raw value when key is unknown", () => {
    expect(getLabel(CATEGORY_LABELS, "nonexistent_value")).toBe(
      "nonexistent_value",
    );
  });
});

describe("constants: ordered arrays", () => {
  it("CATEGORY_ORDER covers every Category exactly once", () => {
    const allCats = Object.values(Category);
    expect(CATEGORY_ORDER.length).toBe(allCats.length);
    expect(new Set(CATEGORY_ORDER).size).toBe(CATEGORY_ORDER.length);
    for (const c of allCats) {
      expect(CATEGORY_ORDER).toContain(c);
    }
  });
});

describe("constants: SEVERITY_BADGE_CLASS matches D-14 palette", () => {
  it("critical uses red", () => {
    expect(SEVERITY_BADGE_CLASS.critical).toContain("bg-red-");
    expect(SEVERITY_BADGE_CLASS.critical).toContain("text-red-");
  });
  it("high uses orange", () => {
    expect(SEVERITY_BADGE_CLASS.high).toContain("bg-orange-");
    expect(SEVERITY_BADGE_CLASS.high).toContain("text-orange-");
  });
  it("medium uses yellow", () => {
    expect(SEVERITY_BADGE_CLASS.medium).toContain("bg-yellow-");
    expect(SEVERITY_BADGE_CLASS.medium).toContain("text-yellow-");
  });
  it("low uses gray", () => {
    expect(SEVERITY_BADGE_CLASS.low).toContain("bg-gray-");
    expect(SEVERITY_BADGE_CLASS.low).toContain("text-gray-");
  });
});

describe("constants: SENTIMENT_BADGE_CLASS matches D-15 palette", () => {
  it("positive uses green", () => {
    expect(SENTIMENT_BADGE_CLASS.positive).toContain("bg-green-");
    expect(SENTIMENT_BADGE_CLASS.positive).toContain("text-green-");
  });
  it("neutral uses gray", () => {
    expect(SENTIMENT_BADGE_CLASS.neutral).toContain("bg-gray-");
    expect(SENTIMENT_BADGE_CLASS.neutral).toContain("text-gray-");
  });
  it("negative uses red", () => {
    expect(SENTIMENT_BADGE_CLASS.negative).toContain("bg-red-");
    expect(SENTIMENT_BADGE_CLASS.negative).toContain("text-red-");
  });
});
