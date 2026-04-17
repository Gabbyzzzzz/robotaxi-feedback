"use client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { TopIssueItem } from "@/types/dashboard";

const GROUP_BADGE: Record<TopIssueItem["group"], string> = {
  safety:     "bg-red-100 text-red-700 border-red-200",
  functional: "bg-orange-100 text-orange-700 border-orange-200",
  experience: "bg-gray-100 text-gray-700 border-gray-200",
};
const GROUP_LABEL: Record<TopIssueItem["group"], string> = {
  safety:     "安全",
  functional: "功能",
  experience: "体验",
};

interface Props { items: TopIssueItem[] }

export function TopIssuesList({ items }: Props) {
  if (items.length === 0) {
    return (
      <Card>
        <CardHeader><CardTitle className="text-base">Top Issues</CardTitle></CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          暂无 Top Issues。请先运行 `npm run classify` 或调用 `/api/admin/classify` 生成分类。
        </CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Top Issues（按 Impact Score 排序）</CardTitle></CardHeader>
      <CardContent>
        <ol className="space-y-2">
          {items.map((t, i) => (
            <li key={t.category} className="flex items-center justify-between gap-4 rounded-md border border-border px-3 py-2">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-muted-foreground w-4">{i + 1}.</span>
                <span className="text-sm font-medium">{t.categoryLabel}</span>
                <Badge variant="outline" className={GROUP_BADGE[t.group]}>{GROUP_LABEL[t.group]}</Badge>
              </div>
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <span>频次 {t.frequency}</span>
                <span>负评 {t.negativeCount}</span>
                <span className="font-semibold text-foreground">Impact {t.impactScore}</span>
              </div>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
