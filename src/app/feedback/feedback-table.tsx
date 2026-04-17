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
import { ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import type { FeedbackListItem, FeedbackSortKey } from "@/types/feedback";

type Props = {
  items: FeedbackListItem[];
  loading: boolean;
  onRowClick?: (item: FeedbackListItem) => void;
  sort: FeedbackSortKey;
  onSortChange: (sort: FeedbackSortKey) => void;
};

function ratingClass(rating: number): string {
  if (rating >= 4) return "bg-green-100 text-green-700 border-green-200";
  if (rating === 3) return "bg-yellow-100 text-yellow-700 border-yellow-200";
  return "bg-red-100 text-red-700 border-red-200";
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function SortIcon({ active, asc }: { active: boolean; asc: boolean }) {
  if (!active) return <ArrowUpDown className="ml-1.5 h-3.5 w-3.5 text-muted-foreground/60" />;
  if (asc)     return <ArrowUp   className="ml-1.5 h-3.5 w-3.5 text-[#FF6600]" />;
  return               <ArrowDown className="ml-1.5 h-3.5 w-3.5 text-[#FF6600]" />;
}

export function FeedbackTable({ items, loading, onRowClick, sort, onSortChange }: Props) {
  const dateAsc = sort === "tripDate_asc";
  const dateActive = sort === "tripDate_asc" || sort === "tripDate_desc";
  const ratingAsc = sort === "rating_asc";
  const ratingActive = sort === "rating_asc" || sort === "rating_desc";

  const toggleDate = () => onSortChange(dateAsc ? "tripDate_desc" : "tripDate_asc");
  const toggleRating = () => onSortChange(ratingAsc ? "rating_desc" : "rating_asc");

  return (
    <div className="rounded-md border border-border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead
              className="w-[70px] cursor-pointer select-none hover:bg-muted/60 group"
              onClick={toggleRating}
            >
              <span className="flex items-center font-medium group-hover:text-foreground transition-colors">
                评分
                <SortIcon active={ratingActive} asc={ratingAsc} />
              </span>
            </TableHead>
            <TableHead>反馈摘要</TableHead>
            <TableHead className="w-[80px]">城市</TableHead>
            <TableHead className="w-[100px]">渠道</TableHead>
            <TableHead
              className="w-[110px] cursor-pointer select-none hover:bg-muted/60 group"
              onClick={toggleDate}
            >
              <span className="flex items-center font-medium group-hover:text-foreground transition-colors">
                日期
                <SortIcon active={dateActive} asc={dateAsc} />
              </span>
            </TableHead>
            <TableHead className="w-[120px]">问题类型</TableHead>
            <TableHead className="w-[80px]">严重度</TableHead>
            <TableHead className="w-[80px]">情绪</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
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
            <TableRow>
              <TableCell
                colSpan={8}
                className="text-center py-12 text-sm text-muted-foreground"
              >
                没有匹配的反馈，请调整筛选条件
              </TableCell>
            </TableRow>
          ) : (
            items.map((it) => (
              <TableRow
                key={it.id}
                onClick={() => onRowClick?.(it)}
                className="cursor-pointer hover:bg-muted/50"
              >
                <TableCell>
                  <Badge variant="outline" className={ratingClass(it.rating)}>
                    {it.rating}★
                  </Badge>
                </TableCell>
                <TableCell className="max-w-[480px]">
                  <p className="line-clamp-2 text-sm">{it.feedbackText}</p>
                </TableCell>
                <TableCell className="text-sm">{it.city}</TableCell>
                <TableCell className="text-sm">
                  {getLabel(FEEDBACK_SOURCE_LABELS, it.feedbackSource)}
                </TableCell>
                <TableCell className="text-sm">{formatDate(it.tripDate)}</TableCell>
                <TableCell>
                  {it.enrichment ? (
                    <Badge variant="outline">
                      {getLabel(CATEGORY_LABELS, it.enrichment.category)}
                    </Badge>
                  ) : "—"}
                </TableCell>
                <TableCell>
                  {it.enrichment ? (
                    <Badge variant="outline" className={SEVERITY_BADGE_CLASS[it.enrichment.severity]}>
                      {getLabel(SEVERITY_LABELS, it.enrichment.severity)}
                    </Badge>
                  ) : "—"}
                </TableCell>
                <TableCell>
                  {it.enrichment ? (
                    <Badge variant="outline" className={SENTIMENT_BADGE_CLASS[it.enrichment.sentiment]}>
                      {getLabel(SENTIMENT_LABELS, it.enrichment.sentiment)}
                    </Badge>
                  ) : "—"}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
