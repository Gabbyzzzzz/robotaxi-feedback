"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  parseQueryFromSearchParams,
  serializeQueryToSearchParams,
  buildQueryString,
} from "./feedback-query";
import type {
  FeedbackListQuery,
  FeedbackListResponse,
} from "@/types/feedback";

/**
 * 从当前 URL 读取 FeedbackListQuery；
 * updateQuery() 通过 router.replace 将新 query 写入 URL（D-10 URL 状态）。
 */
export function useFeedbackQuery() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const query = useMemo<FeedbackListQuery>(
    () => parseQueryFromSearchParams(new URLSearchParams(searchParams.toString())),
    [searchParams],
  );

  const updateQuery = useCallback(
    (next: FeedbackListQuery) => {
      const sp = serializeQueryToSearchParams(next);
      const qs = sp.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router],
  );

  return { query, updateQuery };
}

/**
 * 每当 query 变化时请求 /api/feedback；
 * 返回 { data, loading, error, refetch }。
 */
export function useFeedbackData(query: FeedbackListQuery) {
  const [data, setData] = useState<FeedbackListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const refetch = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const url = `/api/feedback${buildQueryString(query)}`;

    // 首次失败后自动重试一次（应对 Neon 连接冷启动）
    const doFetch = (attempt: number): Promise<FeedbackListResponse> =>
      fetch(url, { signal: controller.signal }).then(async (res) => {
        if (!res.ok) {
          if (attempt < 2) {
            return new Promise<FeedbackListResponse>((resolve, reject) => {
              setTimeout(() => doFetch(attempt + 1).then(resolve, reject), 800);
            });
          }
          throw new Error(`HTTP ${res.status}`);
        }
        return res.json() as Promise<FeedbackListResponse>;
      });

    doFetch(1)
      .then((body) => {
        setData(body);
        setLoading(false);
      })
      .catch((e: unknown) => {
        if ((e as { name?: string }).name === "AbortError") return;
        setError(e instanceof Error ? e.message : "加载失败");
        setLoading(false);
      });

    return () => controller.abort();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    query.page, query.pageSize, query.sort,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    query.rating?.join(","),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    query.city?.join(","),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    query.channel?.join(","),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    query.category?.join(","),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    query.severity?.join(","),
    query.route, query.dateFrom, query.dateTo,
    reloadKey,
  ]);

  return { data, loading, error, refetch };
}
