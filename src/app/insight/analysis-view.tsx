"use client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CATEGORY_LABELS, CATEGORY_GROUP, getLabel } from "@/lib/constants";
import type { Category } from "@prisma/client";
import type { CategoryGroup } from "@/lib/constants";
import type { PerIssueAnalysis, Recommendation } from "@/types/insight";

const GROUP_BADGE: Record<CategoryGroup, string> = {
  safety:     "bg-red-100 text-red-700 border-red-200",
  functional: "bg-orange-100 text-orange-700 border-orange-200",
  experience: "bg-gray-100 text-gray-700 border-gray-200",
};
const GROUP_LABEL: Record<CategoryGroup, string> = {
  safety: "安全", functional: "功能", experience: "体验",
};
// 左侧色条：安全=红、功能=橙、体验=灰
const GROUP_CARD_BORDER: Record<CategoryGroup, string> = {
  safety:     "border-l-4 border-l-red-500",
  functional: "border-l-4 border-l-orange-400",
  experience: "border-l-4 border-l-gray-200",
};

interface Props {
  overallSummary: string;
  perIssue: PerIssueAnalysis[];
  recommendations: Recommendation[];
  modelVersion: string;
  generatedAt: string;
}

export function AnalysisView({ overallSummary, perIssue, recommendations, modelVersion, generatedAt }: Props) {
  return (
    <>
      {/* D-04 整体摘要 — section 2, gray-50 */}
      <div
        id="summary"
        className="border-t border-gray-100 bg-gray-50"
        style={{ scrollMarginTop: "80px" }}
      >
        <div className="mx-auto max-w-screen-2xl px-6 py-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">整体摘要</CardTitle>
              <p className="text-xs text-gray-400">
                生成于 {new Date(generatedAt).toLocaleString("zh-CN")} · 模型 {modelVersion}
              </p>
            </CardHeader>
            <CardContent className="text-sm leading-relaxed">{overallSummary}</CardContent>
          </Card>
        </div>
      </div>

      {/* D-05 问题详情 — section 3, white */}
      <div
        id="detail"
        className="border-t border-gray-100 bg-white"
        style={{ scrollMarginTop: "80px" }}
      >
        <div className="mx-auto max-w-screen-2xl px-6 py-6 space-y-3">
          <h3 className="text-base font-semibold">问题详情</h3>
          {perIssue.map((p) => {
            const cat = p.category as Category;
            const group: CategoryGroup = CATEGORY_GROUP[cat] ?? "experience";
            const label = getLabel(CATEGORY_LABELS, cat);
            return (
              <Card key={p.category} className={GROUP_CARD_BORDER[group]}>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <span>{label}</span>
                    <Badge variant="outline" className={GROUP_BADGE[group]}>{GROUP_LABEL[group]}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <p className="text-sm leading-relaxed">{p.summary}</p>
                  <ul className="space-y-1">
                    {p.quotes.map((q, i) => (
                      <li key={i} className="text-sm text-muted-foreground border-l-2 border-[#FF6600] pl-3 bg-gray-50 rounded py-1">
                        &ldquo;{q}&rdquo;
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* D-06 产品建议 — section 4, gray-50 */}
      <div
        id="recommendations"
        className="border-t border-gray-100 bg-gray-50"
        style={{ scrollMarginTop: "80px" }}
      >
        <div className="mx-auto max-w-screen-2xl px-6 py-6 space-y-3">
          <h3 className="text-base font-semibold">产品建议</h3>
          {recommendations.map((r, i) => {
            const cat = r.addressesCategory as Category;
            const group: CategoryGroup = CATEGORY_GROUP[cat] ?? "experience";
            const categoryLabel = getLabel(CATEGORY_LABELS, cat);
            return (
              <Card key={i}>
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={GROUP_BADGE[group]}>{GROUP_LABEL[group]}</Badge>
                    <span className="text-sm font-semibold">{categoryLabel}</span>
                  </div>
                </CardHeader>
                <CardContent className="text-sm leading-relaxed text-muted-foreground">
                  {r.text}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </>
  );
}
