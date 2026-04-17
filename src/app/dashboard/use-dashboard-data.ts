"use client";
import { useEffect, useState } from "react";
import type {
  MetricsResponse,
  TrendResponse,
  DistributionsResponse,
  TopIssuesResponse,
} from "@/types/dashboard";

export interface DashboardData {
  metrics: MetricsResponse | null;
  trend: TrendResponse | null;
  distributions: DistributionsResponse | null;
  topIssues: TopIssuesResponse | null;
}

export interface DashboardState {
  data: DashboardData;
  loading: boolean;
  error: string | null;
}

async function fetchJSON<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return (await res.json()) as T;
}

export function useDashboardData(): DashboardState {
  const [data, setData] = useState<DashboardData>({
    metrics: null, trend: null, distributions: null, topIssues: null,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([
      fetchJSON<MetricsResponse>("/api/dashboard/metrics"),
      fetchJSON<TrendResponse>("/api/dashboard/trend"),
      fetchJSON<DistributionsResponse>("/api/dashboard/distributions"),
      fetchJSON<TopIssuesResponse>("/api/dashboard/top-issues"),
    ])
      .then(([metrics, trend, distributions, topIssues]) => {
        if (cancelled) return;
        setData({ metrics, trend, distributions, topIssues });
      })
      .catch((err) => { if (!cancelled) setError(err?.message ?? "加载失败"); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  return { data, loading, error };
}
