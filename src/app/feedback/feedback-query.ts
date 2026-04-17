/**
 * Pure (de)serialization of FeedbackListQuery <-> URLSearchParams.
 * D-10: Filter state lives in the URL so it's bookmarkable + back-button-friendly.
 * No React imports — keep this side-effect-free and unit-testable.
 */

import {
  ALL_CATEGORY_VALUES,
  ALL_SEVERITY_VALUES,
  ALL_FEEDBACK_SOURCE_VALUES,
  CITY_ORDER,
} from "@/lib/constants";
import type { Category, Severity, FeedbackSource } from "@prisma/client";
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  FEEDBACK_SORT_VALUES,
  type FeedbackListQuery,
  type FeedbackSortKey,
} from "@/types/feedback";

function splitCsv(raw: string | null): string[] {
  if (!raw) return [];
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}

function intsIn(raw: string | null, allowed: number[]): number[] {
  return splitCsv(raw)
    .map((s) => Number.parseInt(s, 10))
    .filter((n) => Number.isFinite(n) && allowed.includes(n));
}

function enumIn<T extends string>(raw: string | null, allowed: readonly T[]): T[] {
  const set = new Set<string>(allowed);
  return splitCsv(raw).filter((v): v is T => set.has(v));
}

function sortIn(raw: string | null): FeedbackSortKey {
  if (raw && (FEEDBACK_SORT_VALUES as readonly string[]).includes(raw)) {
    return raw as FeedbackSortKey;
  }
  return "tripDate_desc";
}

export function parseQueryFromSearchParams(sp: URLSearchParams): FeedbackListQuery {
  const pageNum = Number.parseInt(sp.get("page") ?? "1", 10);
  const page = Number.isFinite(pageNum) && pageNum > 0 ? pageNum : 1;

  const sizeRaw = Number.parseInt(sp.get("pageSize") ?? String(DEFAULT_PAGE_SIZE), 10);
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Number.isFinite(sizeRaw) ? sizeRaw : DEFAULT_PAGE_SIZE));

  const rating   = intsIn(sp.get("rating"), [1, 2, 3, 4, 5]);
  const city     = enumIn(sp.get("city"), CITY_ORDER as readonly string[]);
  const channel  = enumIn<FeedbackSource>(sp.get("channel"), ALL_FEEDBACK_SOURCE_VALUES);
  const category = enumIn<Category>(sp.get("category"), ALL_CATEGORY_VALUES);
  const severity = enumIn<Severity>(sp.get("severity"), ALL_SEVERITY_VALUES);
  const route    = (sp.get("route") ?? "").trim();
  const dateFrom = sp.get("dateFrom") ?? undefined;
  const dateTo   = sp.get("dateTo") ?? undefined;

  const q: FeedbackListQuery = {
    page,
    pageSize,
    sort: sortIn(sp.get("sort")),
  };
  if (rating.length)   q.rating = rating;
  if (city.length)     q.city = city;
  if (channel.length)  q.channel = channel;
  if (category.length) q.category = category;
  if (severity.length) q.severity = severity;
  if (route)           q.route = route;
  if (dateFrom)        q.dateFrom = dateFrom;
  if (dateTo)          q.dateTo = dateTo;
  return q;
}

export function serializeQueryToSearchParams(q: FeedbackListQuery): URLSearchParams {
  const sp = new URLSearchParams();
  if (q.page > 1)                           sp.set("page", String(q.page));
  if (q.pageSize !== DEFAULT_PAGE_SIZE)     sp.set("pageSize", String(q.pageSize));
  if (q.sort && q.sort !== "tripDate_desc") sp.set("sort", q.sort);
  if (q.rating?.length)   sp.set("rating", q.rating.join(","));
  if (q.city?.length)     sp.set("city", q.city.join(","));
  if (q.channel?.length)  sp.set("channel", q.channel.join(","));
  if (q.category?.length) sp.set("category", q.category.join(","));
  if (q.severity?.length) sp.set("severity", q.severity.join(","));
  if (q.route)            sp.set("route", q.route);
  if (q.dateFrom)         sp.set("dateFrom", q.dateFrom);
  if (q.dateTo)           sp.set("dateTo", q.dateTo);
  return sp;
}

export function buildQueryString(q: FeedbackListQuery): string {
  // 始终包含 page + pageSize + sort，方便 /api/feedback 服务端调试
  const sp = new URLSearchParams();
  sp.set("page", String(q.page));
  sp.set("pageSize", String(q.pageSize));
  sp.set("sort", q.sort);
  if (q.rating?.length)   sp.set("rating", q.rating.join(","));
  if (q.city?.length)     sp.set("city", q.city.join(","));
  if (q.channel?.length)  sp.set("channel", q.channel.join(","));
  if (q.category?.length) sp.set("category", q.category.join(","));
  if (q.severity?.length) sp.set("severity", q.severity.join(","));
  if (q.route)            sp.set("route", q.route);
  if (q.dateFrom)         sp.set("dateFrom", q.dateFrom);
  if (q.dateTo)           sp.set("dateTo", q.dateTo);
  return `?${sp.toString()}`;
}

export const FILTER_KEYS = [
  "rating",
  "city",
  "channel",
  "category",
  "severity",
  "route",
  "dateFrom",
  "dateTo",
] as const satisfies readonly (keyof FeedbackListQuery)[];

export type FilterKey = (typeof FILTER_KEYS)[number];

export function countActiveFilters(q: FeedbackListQuery): number {
  let n = 0;
  for (const k of FILTER_KEYS) {
    const v = q[k];
    if (Array.isArray(v) ? v.length > 0 : typeof v === "string" ? v.length > 0 : false) n++;
  }
  return n;
}

export function clearAllFilters(q: FeedbackListQuery): FeedbackListQuery {
  return { page: 1, pageSize: q.pageSize, sort: q.sort };
}

export function removeFilter<K extends FilterKey>(
  q: FeedbackListQuery,
  key: K,
  value?: string | number,
): FeedbackListQuery {
  const next: FeedbackListQuery = { ...q, page: 1 };
  const current = next[key];
  if (Array.isArray(current) && value !== undefined) {
    const filtered = (current as Array<string | number>).filter((v) => v !== value);
    if (filtered.length === 0) {
      delete next[key];
    } else {
      (next as unknown as Record<string, unknown>)[key] = filtered;
    }
  } else {
    delete next[key];
  }
  return next;
}
