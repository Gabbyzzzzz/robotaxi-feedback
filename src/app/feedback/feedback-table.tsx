"use client";

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CATEGORY_LABELS,
  SEVERITY_LABELS,
  SENTIMENT_LABELS,
  FEEDBACK_SOURCE_LABELS,
  SEVERITY_BADGE_CLASS,
  SENTIMENT_BADGE_CLASS,
  getLabel,
} from "@/lib/constants";
import type { FeedbackListItem } from "@/types/feedback";

type Props = {
  items: FeedbackListItem[];
  loading: boolean;
  onRowClick?: (item: FeedbackListItem) => void;
};

// 评分徽章颜色（D-06：数字 + ★，颜色编码）
function ratingClass(rating: number): string {
  if (rating >= 4) return "bg-green-100 text-green-700 border-green-200";
  if (rating === 3) return "bg-yellow-100 text-yellow-700 border-yellow-200";
  return "bg-red-100 text-red-700 border-red-200";
}

// 格式化 ISO 日期为 yyyy-mm-dd
function formatDate(iso: string): string {
  const d = new Date(iso);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * 反馈列表表格 (D-05/D-06/D-07)
 * - loading=true 时显示骨架屏
 * - onRowClick 由 plan 02-03 的 Sheet 接入
 */
export function FeedbackTable({ items, loading, onRowClick }: Props) {
  return (
    <div className="rounded-md border border-border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[60px]">评分</TableHead>
            <TableHead>反馈摘要</TableHead>
            <TableHead className="w-[80px]">城市</TableHead>
            <TableHead className="w-[100px]">渠道</TableHead>
            <TableHead className="w-[100px]">日期</TableHead>
            <TableHead className="w-[120px]">问题类型</TableHead>
            <TableHead className="w-[80px]">严重度</TableHead>
            <TableHead className="w-[80px]">情绪</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            // 骨架屏：8 行占位
            Array.from({ length: 8 }).map((_, i) => (
              <TableRow key={`sk-${i}`}>
                {Array.from({ length: 8 }).map((__, j) => (
                  <TableCell key={`sk-${i}-${j}`}>
                    <Skeleton className="h-4 w-full" />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : items.length === 0 ? (
            // 空结果提示
            <TableRow>
              <TableCell
                colSpan={8}
                className="text-center py-12 text-sm text-muted-foreground"
              >
                没有匹配的反馈，请调整筛选条件
              </TableCell>
            </TableRow>
          ) : (
            // 数据行
            items.map((it) => (
              <TableRow
                key={it.id}
                onClick={() => onRowClick?.(it)}
                className="cursor-pointer hover:bg-muted/50"
              >
                {/* 评分 (D-06) */}
                <TableCell>
                  <Badge variant="outline" className={ratingClass(it.rating)}>
                    {it.rating}★
                  </Badge>
                </TableCell>
                {/* 反馈摘要 (D-07: 2 行截断) */}
                <TableCell className="max-w-[480px]">
                  <p className="line-clamp-2 text-sm">{it.feedbackText}</p>
                </TableCell>
                {/* 城市 */}
                <TableCell className="text-sm">{it.city}</TableCell>
                {/* 渠道 */}
                <TableCell className="text-sm">
                  {getLabel(FEEDBACK_SOURCE_LABELS, it.feedbackSource)}
                </TableCell>
                {/* 日期 */}
                <TableCell className="text-sm">{formatDate(it.tripDate)}</TableCell>
                {/* 问题类型 (AI 标注) */}
                <TableCell>
                  {it.enrichment ? (
                    <Badge variant="outline">
                      {getLabel(CATEGORY_LABELS, it.enrichment.category)}
                    </Badge>
                  ) : (
                    "—"
                  )}
                </TableCell>
                {/* 严重度 (D-14) */}
                <TableCell>
                  {it.enrichment ? (
                    <Badge
                      variant="outline"
                      className={SEVERITY_BADGE_CLASS[it.enrichment.severity]}
                    >
                      {getLabel(SEVERITY_LABELS, it.enrichment.severity)}
                    </Badge>
                  ) : (
                    "—"
                  )}
                </TableCell>
                {/* 情绪 (D-15) */}
                <TableCell>
                  {it.enrichment ? (
                    <Badge
                      variant="outline"
                      className={SENTIMENT_BADGE_CLASS[it.enrichment.sentiment]}
                    >
                      {getLabel(SENTIMENT_LABELS, it.enrichment.sentiment)}
                    </Badge>
                  ) : (
                    "—"
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
