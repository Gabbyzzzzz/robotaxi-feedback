"use client";

import { useState } from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import {
  Select,
  SelectTrigger,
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
import type { FeedbackListQuery } from "@/types/feedback";
import type { FeedbackSource } from "@prisma/client";

type Props = {
  query: FeedbackListQuery;
  onChange: (next: FeedbackListQuery) => void;
};

function toggle<T>(arr: T[] | undefined, value: T): T[] {
  const list = arr ?? [];
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

/** 单选下拉筛选器，未选中时显示 placeholder，选中时显示中文 label */
function FilterSelect({
  placeholder,
  value,
  onClear,
  onSelect,
  options,
  width = "w-[140px]",
}: {
  placeholder: string;
  value: string | undefined;
  onClear: () => void;
  onSelect: (v: string) => void;
  options: { value: string; label: string }[];
  width?: string;
}) {
  return (
    <Select
      value={value ?? ""}
      onValueChange={(raw) => {
        if (!raw || raw === "__clear__") onClear();
        else onSelect(raw);
      }}
    >
      <SelectTrigger className={`${width} justify-between`}>
        <span className={value ? "text-foreground" : "text-muted-foreground"}>
          {value ? getLabel(Object.fromEntries(options.map((o) => [o.value, o.label])), value) : placeholder}
        </span>
      </SelectTrigger>
      <SelectContent>
        {value ? (
          <SelectItem value="__clear__">全部 {placeholder}</SelectItem>
        ) : null}
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function FilterBar({ query, onChange }: Props) {
  const [routeDraft, setRouteDraft] = useState(query.route ?? "");

  const update = (patch: Partial<FeedbackListQuery>) =>
    onChange({ ...query, ...patch, page: 1 });

  const clearField = (key: keyof FeedbackListQuery) => {
    const next = { ...query, page: 1 } as FeedbackListQuery;
    delete next[key];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {/* 第一行：下拉筛选 + 日期范围 */}
      <div className="flex flex-wrap items-center gap-3">
        {/* 城市 */}
        <FilterSelect
          placeholder="城市"
          width="w-[130px]"
          value={query.city?.[0]}
          onClear={() => clearField("city")}
          onSelect={(v) => update({ city: [v as "广州" | "上海" | "北京" | "武汉"] })}
          options={CITY_ORDER.map((c) => ({ value: c, label: c }))}
        />

        {/* 渠道 */}
        <FilterSelect
          placeholder="渠道"
          width="w-[150px]"
          value={query.channel?.[0]}
          onClear={() => clearField("channel")}
          onSelect={(v) => update({ channel: [v as FeedbackSource] })}
          options={FEEDBACK_SOURCE_ORDER.map((s) => ({ value: s, label: getLabel(FEEDBACK_SOURCE_LABELS, s) }))}
        />

        {/* 问题类型 */}
        <FilterSelect
          placeholder="问题类型"
          width="w-[150px]"
          value={query.category?.[0]}
          onClear={() => clearField("category")}
          onSelect={(v) => update({ category: [v as never] })}
          options={CATEGORY_ORDER.map((c) => ({ value: c, label: getLabel(CATEGORY_LABELS, c) }))}
        />

        {/* 严重度 */}
        <FilterSelect
          placeholder="严重度"
          width="w-[130px]"
          value={query.severity?.[0]}
          onClear={() => clearField("severity")}
          onSelect={(v) => update({ severity: [v as never] })}
          options={SEVERITY_ORDER.map((s) => ({ value: s, label: getLabel(SEVERITY_LABELS, s) }))}
        />

        {/* 日期范围 (D-03) */}
        <Popover>
          <PopoverTrigger
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm font-normal hover:bg-muted transition-colors h-9"
          >
            <CalendarIcon className="h-4 w-4 shrink-0" />
            <span className={query.dateFrom || query.dateTo ? "text-foreground" : "text-muted-foreground"}>
              {query.dateFrom || query.dateTo
                ? `${query.dateFrom ?? "…"} ~ ${query.dateTo ?? "…"}`
                : "行程日期"}
            </span>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="range"
              selected={
                query.dateFrom || query.dateTo
                  ? {
                      from: query.dateFrom ? new Date(query.dateFrom) : undefined,
                      to:   query.dateTo   ? new Date(query.dateTo)   : undefined,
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
      </div>

      {/* 第二行：评分切换 + 路线搜索 */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">评分</span>
        {RATING_ORDER.map((r) => {
          const active = (query.rating ?? []).includes(r);
          return (
            <Button
              key={r}
              type="button"
              size="sm"
              variant={active ? "default" : "outline"}
              className={active ? "bg-[#FF6600] hover:bg-[#E55A00] text-white border-transparent" : ""}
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
