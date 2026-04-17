"use client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CATEGORY_LABELS, getLabel } from "@/lib/constants";
import type { Category } from "@prisma/client";
import type { PerIssueAnalysis, Recommendation } from "@/types/insight";

interface Props {
  overallSummary: string;
  perIssue: PerIssueAnalysis[];
  recommendations: Recommendation[];
  modelVersion: string;       // shown here per D-10 (detail view only)
  generatedAt: string;
}

export function AnalysisView({ overallSummary, perIssue, recommendations, modelVersion, generatedAt }: Props) {
  return (
    <div className="space-y-4">
      {/* D-04 整体摘要 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">整体摘要</CardTitle>
          <p className="text-xs text-muted-foreground">
            生成于 {new Date(generatedAt).toLocaleString("zh-CN")} · 模型 {modelVersion}
          </p>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed">{overallSummary}</CardContent>
      </Card>

      {/* D-05 各 issue 分析 + 乘客原声 */}
      <div className="space-y-3">
        {perIssue.map((p) => {
          const label = getLabel(CATEGORY_LABELS, p.category as Category);
          return (
            <Card key={p.category}>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <span>{label}</span>
                  <Badge variant="outline">{p.category}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-sm leading-relaxed">{p.summary}</p>
                <ul className="space-y-1">
                  {p.quotes.map((q, i) => (
                    <li key={i} className="text-sm text-muted-foreground border-l-2 border-[#FF6600] pl-3">
                      &ldquo;{q}&rdquo;
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* D-06 产品建议 */}
      <Card>
        <CardHeader><CardTitle className="text-base">产品建议</CardTitle></CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {recommendations.map((r, i) => {
              const label = getLabel(CATEGORY_LABELS, r.addressesCategory as Category);
              return (
                <li key={i} className="text-sm">
                  <Badge variant="outline" className="mr-2">{label}</Badge>
                  {r.text}
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
