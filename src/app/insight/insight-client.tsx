"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SiteNav } from "@/components/site-nav";
import { SnapshotSelect } from "./snapshot-select";
import { TopIssuesList } from "./top-issues-list";
import { AnalysisView } from "./analysis-view";
import { useTopIssues, useSnapshots, useLoadedSnapshot, useGenerate } from "./use-insight-data";
import type { InsightGenerateResponse } from "@/types/insight";

export function InsightClient() {
  // D-02 页面顺序：
  //   snapshot selector (near top) → Top Issues → Generate button → Analysis
  const { data: topIssues, loading: topLoading } = useTopIssues();
  const { items: snapshots, refresh: refreshSnapshots } = useSnapshots();
  const [selectedId, setSelectedId] = useState<string | null>(null);   // null = Latest (D-11)
  const [current, setCurrent] = useState<InsightGenerateResponse | null>(null);
  const { data: loaded, loading: loadingSnapshot } = useLoadedSnapshot(selectedId);
  const { generate, loading: generating } = useGenerate();

  // D-03: 选择历史快照时用其数据重新填充
  useEffect(() => {
    if (selectedId && loaded) setCurrent(loaded);
    if (!selectedId) {
      // Latest analysis: auto-load the newest snapshot from the list if none generated yet this session
      if (!current && snapshots.length > 0) {
        setSelectedId(snapshots[0].id);   // triggers useLoadedSnapshot
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, loaded, snapshots]);

  async function onGenerate() {
    const result = await generate();
    if (result) {
      setCurrent(result);
      setSelectedId(null);              // "Latest analysis"
      refreshSnapshots();
      toast.success("分析已生成并保存为快照");
    } else {
      toast.error("生成失败，请稍后重试");
    }
  }

  return (
    <>
      <SiteNav />
      <div className="mx-auto max-w-screen-2xl px-6 py-6 space-y-6">
        {/* D-02 snapshot selector near the top */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">历史快照</p>
            <div className="mt-1">
              <SnapshotSelect items={snapshots} value={selectedId} onChange={setSelectedId} />
            </div>
          </div>
          <Button onClick={onGenerate} disabled={generating} className="bg-[#FF6600] hover:bg-[#FF6600]/90">
            {generating ? "分析中 ~30s..." : "Generate Analysis"}
          </Button>
        </div>

        {/* Top Issues */}
        {topLoading ? (
          <Skeleton className="h-48 w-full" />
        ) : (
          <TopIssuesList items={topIssues ?? []} />
        )}

        {/* Analysis area */}
        {generating || loadingSnapshot ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : current ? (
          <AnalysisView
            overallSummary={current.overallSummary}
            perIssue={current.perIssue}
            recommendations={current.recommendations}
            modelVersion={current.modelVersion}
            generatedAt={current.generatedAt}
          />
        ) : (
          <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            暂无分析。点击 &ldquo;Generate Analysis&rdquo; 触发首次 AI 分析（约 30 秒）。
          </div>
        )}
      </div>
    </>
  );
}
