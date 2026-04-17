import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/db", () => ({ prisma: {} }));

// createMock を factory 内部で参照するためモジュール外に出す
// vi.hoisted を使って hoisting の問題を回避する
const { createMock } = vi.hoisted(() => {
  return { createMock: vi.fn() };
});

vi.mock("@anthropic-ai/sdk", () => {
  // 必须使用 class 语法让 `new Anthropic(...)` 能正常工作
  class MockAnthropic {
    messages = { create: createMock };
    constructor(_opts: unknown) {}
  }
  return { default: MockAnthropic };
});

import { classifyBatch } from "./ai";

describe("classifyBatch", () => {
  beforeEach(() => { createMock.mockReset(); });

  it("parses a valid tool_use response", async () => {
    createMock.mockResolvedValue({
      content: [{
        type: "tool_use",
        name: "record_classifications",
        input: { results: [
          { feedbackId: "a", category: "driving_comfort", sentiment: "negative", severity: "medium", issueTags: ["急刹"], confidence: 0.9 },
          { feedbackId: "b", category: "route_planning",  sentiment: "negative", severity: "low",    issueTags: [],       confidence: 0.7 },
        ]},
      }],
    });
    const out = await classifyBatch([
      { id: "a", rating: 2, feedbackText: "急刹很难受", city: "广州", feedbackSource: "app_rating" },
      { id: "b", rating: 3, feedbackText: "绕路了",     city: "上海", feedbackSource: "app_rating" },
    ]);
    expect(out).toHaveLength(2);
    expect(out[0].category).toBe("driving_comfort");
  });

  it("falls back to category=other for unknown category value", async () => {
    createMock.mockResolvedValue({
      content: [{
        type: "tool_use",
        name: "record_classifications",
        input: { results: [
          { feedbackId: "c", category: "customer_service", sentiment: "negative", severity: "low", issueTags: [], confidence: 0.5 },
        ]},
      }],
    });
    const out = await classifyBatch([
      { id: "c", rating: 3, feedbackText: "x", city: "北京", feedbackSource: "app_rating" },
    ]);
    expect(out[0].category).toBe("other");
  });

  it("throws when no tool_use block is present", async () => {
    createMock.mockResolvedValue({
      content: [{ type: "text", text: "preamble only" }],
    });
    await expect(classifyBatch([
      { id: "d", rating: 5, feedbackText: "x", city: "武汉", feedbackSource: "app_rating" },
    ])).rejects.toThrow("No tool_use block in response");
  });
});
