"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SnapshotSelect } from "./snapshot-select";
import { TopIssuesList } from "./top-issues-list";
import { AnalysisView } from "./analysis-view";
import { useTopIssues, useSnapshots, useLoadedSnapshot, useGenerate } from "./use-insight-data";
import type { InsightGenerateResponse } from "@/types/insight";

export function InsightClient() {
  const { data: topIssues, loading: topLoading } = useTopIssues();
  const { items: snapshots, refresh: refreshSnapshots } = useSnapshots();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [current, setCurrent] = useState<InsightGenerateResponse | null>(null);
  const { data: loaded, loading: loadingSnapshot } = useLoadedSnapshot(selectedId);
  const { generate, loading: generating } = useGenerate();

  // D-03: 选择历史快照时用其数据重新填充
  useEffect(() => {
    if (selectedId && loaded) setCurrent(loaded);
    if (!selectedId) {
      if (!current && snapshots.length > 0) {
        setSelectedId(snapshots[0].id);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, loaded, snapshots]);

  async function onGenerate() {
    const result = await generate();
    if (result) {
      setCurrent(result);
      setSelectedId(null);
      refreshSnapshots();
      toast.success("分析已生成并保存为快照");
    } else {
      toast.error("生成失败，请稍后重试");
    }
  }

  return (
    <>
      {/* Controls — snapshot selector + generate button */}
      <div className="mx-auto max-w-screen-2xl px-6 py-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">历史快照</p>
            <div className="mt-1">
              <SnapshotSelect items={snapshots} value={selectedId} onChange={setSelectedId} />
            </div>
          </div>
          <Button
            onClick={onGenerate}
            disabled={generating}
            className="bg-[#FF6600] hover:bg-[#FF6600]/90 min-w-[120px]"
          >
            {generating ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" />正在分析...</>
            ) : "生成分析"}
          </Button>
        </div>
      </div>

      {/* Top Issues — section 1, white */}
      <div
        id="top-issues"
        className="border-t border-gray-100 bg-white"
        style={{ scrollMarginTop: "80px" }}
      >
        <div className="mx-auto max-w-screen-2xl px-6 py-6">
          {topLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : (
            <TopIssuesList items={topIssues ?? []} />
          )}
        </div>
      </div>

      {/* Analysis area — sections 2-4 rendered by AnalysisView */}
      {generating || loadingSnapshot ? (
        <div className="border-t border-gray-100">
          <div className="mx-auto max-w-screen-2xl px-6 py-6 space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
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
        <div className="border-t border-gray-100 mx-auto max-w-screen-2xl px-6 py-6">
          <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            暂无分析。点击 &ldquo;生成分析&rdquo; 触发首次 AI 分析（约 30 秒）。
          </div>
        </div>
      )}
    </>
  );
}
