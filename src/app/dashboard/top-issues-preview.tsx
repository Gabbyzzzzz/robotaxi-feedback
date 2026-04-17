"use client";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { TopIssuesResponse } from "@/types/dashboard";

interface Props { data: TopIssuesResponse | null; loading: boolean; }

const GROUP_LABEL: Record<"safety" | "functional" | "experience", string> = {
  safety: "安全类", functional: "功能类", experience: "体验类",
};

export function TopIssuesPreview({ data, loading }: Props) {
  return (
    <Card className="shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="text-base">Top Issues 预览</CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            按 Impact Score = 频次 × 权重 × 负面占比 排序（安全=3 / 功能=2 / 体验=1）
          </p>
        </div>
        <Link
          href="/insight"
          className="text-sm font-medium text-[#FF6600] hover:underline"
        >
          查看完整 AI 洞察 →
        </Link>
      </CardHeader>
      <CardContent>
        {loading && !data ? (
          <p className="text-sm text-muted-foreground">加载中…</p>
        ) : !data || data.items.length === 0 ? (
          <p className="text-sm text-muted-foreground">暂无 Top Issues 数据</p>
        ) : (
          <ol className="divide-y divide-border">
            {data.items.map((it, idx) => (
              <li key={it.category}>
                <Link
                  href="/insight"
                  className="flex items-center gap-4 py-3 hover:bg-muted/40 px-2 -mx-2 rounded-md transition-colors"
                >
                  <span className="text-lg font-semibold tabular-nums text-muted-foreground w-6">{idx + 1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{it.categoryLabel}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {GROUP_LABEL[it.group]} · 频次 {it.frequency} · 负面 {(it.negativeRatio * 100).toFixed(0)}%
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground">Impact</div>
                    <div className="text-lg font-semibold tabular-nums text-[#FF6600]">{it.impactScore.toFixed(1)}</div>
                  </div>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
