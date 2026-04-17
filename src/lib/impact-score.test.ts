import { describe, it, expect } from "vitest";
import { CATEGORY_GROUP, ALL_CATEGORY_VALUES } from "./constants";
import {
  categoryToGroup,
  categoryWeight,
  computeImpactScore,
} from "./impact-score";

describe("categoryToGroup: group mapping", () => {
  it("Test 1: safety group — system_issue and trust_safety", () => {
    expect(categoryToGroup("system_issue")).toBe("safety");
    expect(categoryToGroup("trust_safety")).toBe("safety");
  });

  it("Test 2: functional group — driving_comfort, pickup_experience, route_planning", () => {
    expect(categoryToGroup("driving_comfort")).toBe("functional");
    expect(categoryToGroup("pickup_experience")).toBe("functional");
    expect(categoryToGroup("route_planning")).toBe("functional");
  });

  it("Test 3: experience group — cabin_environment, positive_general, other", () => {
    expect(categoryToGroup("cabin_environment")).toBe("experience");
    expect(categoryToGroup("positive_general")).toBe("experience");
    expect(categoryToGroup("other")).toBe("experience");
  });
});

describe("categoryWeight: group weights", () => {
  it("Test 4: safety=3, functional=2, experience=1", () => {
    expect(categoryWeight("system_issue")).toBe(3);
    expect(categoryWeight("driving_comfort")).toBe(2);
    expect(categoryWeight("cabin_environment")).toBe(1);
  });
});

describe("computeImpactScore: formula = frequency × weight × negativeRatio", () => {
  it("Test 5: system_issue, frequency=10, negativeRatio=0.8 → 24", () => {
    expect(
      computeImpactScore({ frequency: 10, category: "system_issue", negativeRatio: 0.8 }),
    ).toBe(24);
  });

  it("Test 6: zero frequency → 0", () => {
    expect(
      computeImpactScore({ frequency: 0, category: "driving_comfort", negativeRatio: 0.5 }),
    ).toBe(0);
  });

  it("Test 7: zero negativeRatio → 0", () => {
    expect(
      computeImpactScore({ frequency: 5, category: "driving_comfort", negativeRatio: 0 }),
    ).toBe(0);
  });
});

describe("CATEGORY_GROUP exhaustiveness", () => {
  it("Test 8: every ALL_CATEGORY_VALUES entry has an entry in CATEGORY_GROUP", () => {
    for (const cat of ALL_CATEGORY_VALUES) {
      expect(
        Object.keys(CATEGORY_GROUP),
        `CATEGORY_GROUP missing entry for "${cat}"`,
      ).toContain(cat);
    }
  });
});
