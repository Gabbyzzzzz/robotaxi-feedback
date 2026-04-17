"use client";
import { useCallback, useEffect, useState } from "react";
import type { InsightGenerateResponse, SnapshotListItem, LoadedInsight } from "@/types/insight";
import type { TopIssueItem } from "@/types/dashboard";

export function useTopIssues() {
  const [data, setData] = useState<TopIssueItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    fetch("/api/insight/top-issues?limit=5")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "加载失败");
        setData(j.items as TopIssueItem[]);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "加载失败"))
      .finally(() => setLoading(false));
  }, []);
  return { data, error, loading };
}

export function useSnapshots() {
  const [items, setItems] = useState<SnapshotListItem[]>([]);
  const [refreshTick, setRefreshTick] = useState(0);
  const refresh = useCallback(() => setRefreshTick((n) => n + 1), []);
  useEffect(() => {
    fetch("/api/insight/snapshots")
      .then((r) => r.json())
      .then((j) => setItems(j.items ?? []))
      .catch(() => setItems([]));
  }, [refreshTick]);
  return { items, refresh };
}

export function useLoadedSnapshot(id: string | null) {
  const [data, setData] = useState<LoadedInsight | null>(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!id) { setData(null); return; }
    setLoading(true);
    fetch(`/api/insight/snapshots/${id}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "加载失败");
        setData(j as LoadedInsight);
      })
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [id]);
  return { data, loading };
}

export function useGenerate() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const generate = useCallback(async (): Promise<InsightGenerateResponse | null> => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch("/api/insight/generate", { method: "POST" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "生成失败");
      return j as InsightGenerateResponse;
    } catch (e) {
      setError(e instanceof Error ? e.message : "生成失败");
      return null;
    } finally {
      setLoading(false);
    }
  }, []);
  return { generate, loading, error };
}
