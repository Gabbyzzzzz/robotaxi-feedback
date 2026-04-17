"use client";

import { useState } from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CITY_ORDER,
  FEEDBACK_SOURCE_ORDER,
  FEEDBACK_SOURCE_LABELS,
  CATEGORY_ORDER,
  CATEGORY_LABELS,
  SEVERITY_ORDER,
  SEVERITY_LABELS,
  RATING_ORDER,
  RATING_LABELS,
  getLabel,
} from "@/lib/constants";
import type { FeedbackListQuery, FeedbackSortKey } from "@/types/feedback";
import type { FeedbackSource } from "@prisma/client";

type Props = {
  query: FeedbackListQuery;
  onChange: (next: FeedbackListQuery) => void;
};

// 排序选项标签（D-05 / LIST-05）
const SORT_LABELS: Record<FeedbackSortKey, string> = {
  tripDate_desc: "时间：从新到旧",
  tripDate_asc:  "时间：从旧到新",
  rating_desc:   "评分：从高到低",
  rating_asc:    "评分：从低到高",
};

// 切换多值数组中的某个元素
function toggle<T>(arr: T[] | undefined, value: T): T[] {
  const list = arr ?? [];
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export function FilterBar({ query, onChange }: Props) {
  const [routeDraft, setRouteDraft] = useState(query.route ?? "");

  const update = (patch: Partial<FeedbackListQuery>) =>
    onChange({ ...query, ...patch, page: 1 });

  // 单选 Select 变更处理器（选择"全部"时清除该字段）
  const handleSingleSelect = (
    key: keyof FeedbackListQuery,
    allowedValues: readonly string[],
    raw: string | null,
  ) => {
    if (raw === null) return;
    if (raw === "__all__") {
      const next = { ...query, page: 1 };
      delete (next as Record<string, unknown>)[key];
      onChange(next);
      return;
    }
    if (allowedValues.includes(raw)) {
      update({ [key]: [raw] } as Partial<FeedbackListQuery>);
    }
  };

  return (
    <div className="space-y-3">
      {/* 第一行：下拉筛选 + 日期范围 + 排序 */}
      <div className="flex flex-wrap items-center gap-3">
        {/* 城市 */}
        <Select
          value={query.city?.[0] ?? "__all__"}
          onValueChange={(raw: string | null) =>
            handleSingleSelect("city", CITY_ORDER as readonly string[], raw)
          }
        >
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="城市" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">全部城市</SelectItem>
            {CITY_ORDER.map((c) => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* 渠道 */}
        <Select
          value={query.channel?.[0] ?? "__all__"}
          onValueChange={(raw: string | null) =>
            handleSingleSelect("channel", FEEDBACK_SOURCE_ORDER as readonly string[], raw)
          }
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="渠道" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">全部渠道</SelectItem>
            {FEEDBACK_SOURCE_ORDER.map((s: FeedbackSource) => (
              <SelectItem key={s} value={s}>{getLabel(FEEDBACK_SOURCE_LABELS, s)}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* 问题类型 */}
        <Select
          value={query.category?.[0] ?? "__all__"}
          onValueChange={(raw: string | null) =>
            handleSingleSelect("category", CATEGORY_ORDER as readonly string[], raw)
          }
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="问题类型" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">全部类型</SelectItem>
            {CATEGORY_ORDER.map((c) => (
              <SelectItem key={c} value={c}>{getLabel(CATEGORY_LABELS, c)}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* 严重度 */}
        <Select
          value={query.severity?.[0] ?? "__all__"}
          onValueChange={(raw: string | null) =>
            handleSingleSelect("severity", SEVERITY_ORDER as readonly string[], raw)
          }
        >
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="严重度" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">全部严重度</SelectItem>
            {SEVERITY_ORDER.map((s) => (
              <SelectItem key={s} value={s}>{getLabel(SEVERITY_LABELS, s)}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* 日期范围 (D-03: 日历 Popover) */}
        <Popover>
          <PopoverTrigger
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm font-normal hover:bg-muted transition-colors h-8"
          >
            <CalendarIcon className="h-4 w-4" />
            {query.dateFrom || query.dateTo
              ? `${query.dateFrom ?? "…"} ~ ${query.dateTo ?? "…"}`
              : "行程日期"}
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="range"
              selected={
                query.dateFrom || query.dateTo
                  ? {
                      from: query.dateFrom ? new Date(query.dateFrom) : undefined,
                      to: query.dateTo ? new Date(query.dateTo) : undefined,
                    }
                  : undefined
              }
              onSelect={(range) => {
                const next: FeedbackListQuery = { ...query, page: 1 };
                if (range?.from) next.dateFrom = range.from.toISOString().slice(0, 10);
                else delete next.dateFrom;
                if (range?.to) next.dateTo = range.to.toISOString().slice(0, 10);
                else delete next.dateTo;
                onChange(next);
              }}
              numberOfMonths={2}
            />
          </PopoverContent>
        </Popover>

        {/* 排序 (LIST-05) */}
        <Select
          value={query.sort}
          onValueChange={(raw: string | null) => raw && update({ sort: raw as FeedbackSortKey })}
        >
          <SelectTrigger className="w-[180px] ml-auto">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(SORT_LABELS) as FeedbackSortKey[]).map((k) => (
              <SelectItem key={k} value={k}>{SORT_LABELS[k]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* 第二行：评分切换按钮 (D-06) + 路线搜索 */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground mr-1">评分</span>
        {RATING_ORDER.map((r) => {
          const active = (query.rating ?? []).includes(r);
          return (
            <Button
              key={r}
              type="button"
              size="sm"
              variant={active ? "default" : "outline"}
              className={
                active
                  ? "bg-[#FF6600] hover:bg-[#E55A00] text-white border-transparent"
                  : ""
              }
              onClick={() => update({ rating: toggle(query.rating, r) })}
            >
              {getLabel(RATING_LABELS, r)}
            </Button>
          );
        })}

        <Input
          placeholder="路线包含…"
          value={routeDraft}
          onChange={(e) => setRouteDraft(e.target.value)}
          onBlur={() => {
            const v = routeDraft.trim();
            if (v !== (query.route ?? "")) {
              const next: FeedbackListQuery = { ...query, page: 1 };
              if (v) next.route = v;
              else delete next.route;
              onChange(next);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          }}
          className="w-[200px] ml-2"
        />
      </div>
    </div>
  );
}
