"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CATEGORY_LABELS,
  SEVERITY_LABELS,
  FEEDBACK_SOURCE_LABELS,
  RATING_LABELS,
  getLabel,
} from "@/lib/constants";
import type { FeedbackListQuery } from "@/types/feedback";
import {
  countActiveFilters,
  clearAllFilters,
  removeFilter,
} from "./feedback-query";

type Props = {
  query: FeedbackListQuery;
  total: number | null;
  onChange: (next: FeedbackListQuery) => void;
};

// 单个可删除的筛选标签
function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <Badge variant="outline" className="gap-1 pl-2 pr-1">
      <span>{label}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`移除筛选 ${label}`}
        className="rounded p-0.5 hover:bg-muted"
      >
        <X className="h-3 w-3" />
      </button>
    </Badge>
  );
}

// 活跃筛选标签区域 + 总数量显示 (D-04 / LIST-04)
export function ActiveFilters({ query, total, onChange }: Props) {
  const count = countActiveFilters(query);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* 总条数显示 (LIST-04) */}
      <span className="text-sm text-muted-foreground">
        共 <span className="font-medium text-foreground">{total ?? "—"}</span> 条反馈
        {count > 0 ? `（${count} 个筛选条件）` : ""}
      </span>

      {count === 0 ? null : (
        <>
          {/* 评分标签 */}
          {(query.rating ?? []).map((r) => (
            <Chip
              key={`r-${r}`}
              label={`评分: ${getLabel(RATING_LABELS, r)}`}
              onRemove={() => onChange(removeFilter(query, "rating", r))}
            />
          ))}
          {/* 城市标签 */}
          {(query.city ?? []).map((c) => (
            <Chip
              key={`c-${c}`}
              label={`城市: ${c}`}
              onRemove={() => onChange(removeFilter(query, "city", c))}
            />
          ))}
          {/* 渠道标签 */}
          {(query.channel ?? []).map((s) => (
            <Chip
              key={`ch-${s}`}
              label={`渠道: ${getLabel(FEEDBACK_SOURCE_LABELS, s)}`}
              onRemove={() => onChange(removeFilter(query, "channel", s))}
            />
          ))}
          {/* 问题类型标签 */}
          {(query.category ?? []).map((c) => (
            <Chip
              key={`ct-${c}`}
              label={`类型: ${getLabel(CATEGORY_LABELS, c)}`}
              onRemove={() => onChange(removeFilter(query, "category", c))}
            />
          ))}
          {/* 严重度标签 */}
          {(query.severity ?? []).map((s) => (
            <Chip
              key={`sv-${s}`}
              label={`严重度: ${getLabel(SEVERITY_LABELS, s)}`}
              onRemove={() => onChange(removeFilter(query, "severity", s))}
            />
          ))}
          {/* 路线标签 */}
          {query.route ? (
            <Chip
              label={`路线: ${query.route}`}
              onRemove={() => onChange(removeFilter(query, "route"))}
            />
          ) : null}
          {/* 日期起始标签 */}
          {query.dateFrom ? (
            <Chip
              label={`起始: ${query.dateFrom}`}
              onRemove={() => onChange(removeFilter(query, "dateFrom"))}
            />
          ) : null}
          {/* 日期结束标签 */}
          {query.dateTo ? (
            <Chip
              label={`结束: ${query.dateTo}`}
              onRemove={() => onChange(removeFilter(query, "dateTo"))}
            />
          ) : null}

          {/* 清除全部按钮 (D-04) */}
          <Button
            variant="ghost"
            size="sm"
            className="text-[#FF6600] hover:text-[#E55A00] hover:bg-orange-50 ml-1"
            onClick={() => onChange(clearAllFilters(query))}
          >
            清除全部
          </Button>
        </>
      )}
    </div>
  );
}
