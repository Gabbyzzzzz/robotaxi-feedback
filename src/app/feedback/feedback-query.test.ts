import { describe, it, expect } from "vitest";
import {
  parseQueryFromSearchParams,
  serializeQueryToSearchParams,
  buildQueryString,
  countActiveFilters,
  clearAllFilters,
  removeFilter,
} from "./feedback-query";

describe("feedback-query: parse defaults", () => {
  it("empty params yield page 1 / pageSize 20 / sort tripDate_desc", () => {
    const q = parseQueryFromSearchParams(new URLSearchParams(""));
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(20);
    expect(q.sort).toBe("tripDate_desc");
    expect(q.rating).toBeUndefined();
    expect(q.city).toBeUndefined();
  });

  it("clamps pageSize to 100 max", () => {
    const q = parseQueryFromSearchParams(new URLSearchParams("pageSize=999"));
    expect(q.pageSize).toBe(100);
  });

  it("coerces invalid page to 1", () => {
    const q = parseQueryFromSearchParams(new URLSearchParams("page=abc"));
    expect(q.page).toBe(1);
  });
});

describe("feedback-query: parse + filter values", () => {
  it("parses comma-separated rating", () => {
    const q = parseQueryFromSearchParams(new URLSearchParams("rating=1,2,5"));
    expect(q.rating).toEqual([1, 2, 5]);
  });

  it("parses Chinese city values", () => {
    const q = parseQueryFromSearchParams(new URLSearchParams("city=" + encodeURIComponent("广州,上海")));
    expect(q.city).toEqual(["广州", "上海"]);
  });

  it("drops invalid enum values silently", () => {
    const q = parseQueryFromSearchParams(new URLSearchParams("rating=7,abc&city=paris&category=invalid"));
    expect(q.rating).toBeUndefined();
    expect(q.city).toBeUndefined();
    expect(q.category).toBeUndefined();
  });

  it("parses date range", () => {
    const q = parseQueryFromSearchParams(new URLSearchParams("dateFrom=2026-01-01&dateTo=2026-04-30"));
    expect(q.dateFrom).toBe("2026-01-01");
    expect(q.dateTo).toBe("2026-04-30");
  });

  it("parses sort enum", () => {
    const q = parseQueryFromSearchParams(new URLSearchParams("sort=rating_asc"));
    expect(q.sort).toBe("rating_asc");
  });

  it("falls back to tripDate_desc for invalid sort", () => {
    const q = parseQueryFromSearchParams(new URLSearchParams("sort=foo"));
    expect(q.sort).toBe("tripDate_desc");
  });
});

describe("feedback-query: serialize", () => {
  it("omits defaults", () => {
    const sp = serializeQueryToSearchParams({ page: 1, pageSize: 20, sort: "tripDate_desc" });
    expect(sp.toString()).toBe("");
  });

  it("includes non-default page", () => {
    const sp = serializeQueryToSearchParams({ page: 2, pageSize: 20, sort: "tripDate_desc" });
    expect(sp.get("page")).toBe("2");
  });

  it("serializes filters", () => {
    const sp = serializeQueryToSearchParams({
      page: 1, pageSize: 20, sort: "tripDate_desc",
      rating: [1, 2], city: ["广州"], category: ["driving_comfort"],
    });
    expect(sp.get("rating")).toBe("1,2");
    expect(sp.get("city")).toBe("广州");
    expect(sp.get("category")).toBe("driving_comfort");
  });
});

describe("feedback-query: round-trip", () => {
  it("parse(serialize(q)) === q for fully populated query", () => {
    const original = {
      page: 3, pageSize: 50, sort: "rating_desc" as const,
      rating: [4, 5], city: ["广州", "上海"], channel: ["app_rating"] as const as ("app_rating")[],
      category: ["driving_comfort"] as ("driving_comfort")[],
      severity: ["critical", "high"] as ("critical" | "high")[],
      route: "天河", dateFrom: "2026-01-01", dateTo: "2026-04-30",
    };
    const sp = serializeQueryToSearchParams(original as any);
    const round = parseQueryFromSearchParams(sp);
    expect(round.page).toBe(3);
    expect(round.pageSize).toBe(50);
    expect(round.sort).toBe("rating_desc");
    expect(round.rating).toEqual([4, 5]);
    expect(round.city).toEqual(["广州", "上海"]);
    expect(round.channel).toEqual(["app_rating"]);
    expect(round.category).toEqual(["driving_comfort"]);
    expect(round.severity).toEqual(["critical", "high"]);
    expect(round.route).toBe("天河");
    expect(round.dateFrom).toBe("2026-01-01");
    expect(round.dateTo).toBe("2026-04-30");
  });
});

describe("feedback-query: buildQueryString", () => {
  it("returns ?page=1&pageSize=20&sort=tripDate_desc minimally", () => {
    const qs = buildQueryString({ page: 1, pageSize: 20, sort: "tripDate_desc" });
    expect(qs.startsWith("?")).toBe(true);
    const sp = new URLSearchParams(qs.slice(1));
    expect(sp.get("page")).toBe("1");
    expect(sp.get("pageSize")).toBe("20");
    expect(sp.get("sort")).toBe("tripDate_desc");
  });
});

describe("feedback-query: filter ops", () => {
  it("countActiveFilters counts only filter dims", () => {
    expect(countActiveFilters({ page: 1, pageSize: 20, sort: "tripDate_desc" })).toBe(0);
    expect(countActiveFilters({
      page: 1, pageSize: 20, sort: "tripDate_desc",
      rating: [1], city: ["广州"], dateFrom: "2026-01-01",
    })).toBe(3);
  });

  it("clearAllFilters preserves pageSize+sort, resets page", () => {
    const cleared = clearAllFilters({
      page: 5, pageSize: 50, sort: "rating_desc",
      rating: [1, 2], city: ["广州"],
    });
    expect(cleared).toEqual({ page: 1, pageSize: 50, sort: "rating_desc" });
  });

  it("removeFilter drops single value from multi-value array", () => {
    const next = removeFilter(
      { page: 1, pageSize: 20, sort: "tripDate_desc", rating: [1, 2, 3] },
      "rating",
      2,
    );
    expect(next.rating).toEqual([1, 3]);
  });

  it("removeFilter drops field when array empties", () => {
    const next = removeFilter(
      { page: 1, pageSize: 20, sort: "tripDate_desc", city: ["广州"] },
      "city",
      "广州",
    );
    expect(next.city).toBeUndefined();
  });

  it("removeFilter without value drops the whole field", () => {
    const next = removeFilter(
      { page: 1, pageSize: 20, sort: "tripDate_desc", dateFrom: "2026-01-01" },
      "dateFrom",
    );
    expect(next.dateFrom).toBeUndefined();
  });

  it("removeFilter resets page to 1", () => {
    const next = removeFilter(
      { page: 5, pageSize: 20, sort: "tripDate_desc", rating: [1, 2] },
      "rating",
      1,
    );
    expect(next.page).toBe(1);
  });
});
