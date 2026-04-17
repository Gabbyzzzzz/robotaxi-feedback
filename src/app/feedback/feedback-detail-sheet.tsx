"use client";

import React from "react";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  CATEGORY_LABELS, SEVERITY_LABELS, SENTIMENT_LABELS, FEEDBACK_SOURCE_LABELS,
  TIME_OF_DAY_LABELS, WEATHER_LABELS, FEEDBACK_STATUS_LABELS,
  SEVERITY_BADGE_CLASS, SENTIMENT_BADGE_CLASS, getLabel,
} from "@/lib/constants";
import type { FeedbackListItem } from "@/types/feedback";

type Props = {
  item: FeedbackListItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}`;
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-right">{value}</span>
    </div>
  );
}

function ratingBadgeClass(rating: number): string {
  if (rating >= 4) return "bg-green-100 text-green-700 border-green-200";
  if (rating === 3) return "bg-yellow-100 text-yellow-700 border-yellow-200";
  return "bg-red-100 text-red-700 border-red-200";
}

export function FeedbackDetailSheet({ item, open, onOpenChange }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:w-[40vw] sm:max-w-none overflow-y-auto p-0"
      >
        {item ? (
          <div className="flex flex-col">
            {/* Header — D-09: rating + timestamp + city + channel */}
            <SheetHeader className="px-6 pt-6 pb-3 space-y-3">
              <div className="flex items-center gap-3">
                <Badge variant="outline" className={ratingBadgeClass(item.rating)}>
                  {item.rating}★
                </Badge>
                <SheetTitle className="text-base">反馈详情</SheetTitle>
              </div>
              <SheetDescription className="text-xs text-muted-foreground">
                {formatDateTime(item.tripDate)} · {item.city} · {getLabel(FEEDBACK_SOURCE_LABELS, item.feedbackSource)}
              </SheetDescription>
            </SheetHeader>

            <Separator />

            {/* Full feedback text */}
            <section className="px-6 py-5 space-y-2">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">反馈正文</h3>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{item.feedbackText}</p>
            </section>

            <Separator />

            {/* AI enrichment — every field, audit-friendly */}
            <section className="px-6 py-5 space-y-3">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">AI 标注</h3>
              {item.enrichment ? (
                <>
                  <Row
                    label="问题类型"
                    value={<Badge variant="outline">{getLabel(CATEGORY_LABELS, item.enrichment.category)}</Badge>}
                  />
                  <Row
                    label="严重度"
                    value={
                      <Badge variant="outline" className={SEVERITY_BADGE_CLASS[item.enrichment.severity]}>
                        {getLabel(SEVERITY_LABELS, item.enrichment.severity)}
                      </Badge>
                    }
                  />
                  <Row
                    label="情绪倾向"
                    value={
                      <Badge variant="outline" className={SENTIMENT_BADGE_CLASS[item.enrichment.sentiment]}>
                        {getLabel(SENTIMENT_LABELS, item.enrichment.sentiment)}
                      </Badge>
                    }
                  />
                  <Row
                    label="问题标签"
                    value={
                      <div className="flex flex-wrap justify-end gap-1 max-w-[60%]">
                        {item.enrichment.issueTags.map((tag) => (
                          <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>
                        ))}
                      </div>
                    }
                  />
                  <Row label="置信度" value={`${(item.enrichment.confidence * 100).toFixed(0)}%`} />
                  <Row label="模型版本" value={<code className="text-xs">{item.enrichment.modelVersion}</code>} />
                  <Row label="处理时间" value={formatDateTime(item.enrichment.processedAt)} />
                </>
              ) : (
                <p className="text-sm text-muted-foreground">该反馈尚无 AI 标注。</p>
              )}
            </section>

            <Separator />

            {/* Trip metadata — D-09 */}
            <section className="px-6 py-5 space-y-3">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">行程信息</h3>
              <Row label="路线" value={item.route} />
              <Row label="时段" value={getLabel(TIME_OF_DAY_LABELS, item.timeOfDay)} />
              <Row label="天气" value={getLabel(WEATHER_LABELS, item.weather)} />
              <Row label="是否首次乘坐" value={item.isFirstRide ? "是" : "否"} />
              <Row label="行程时长" value={`${item.tripDuration} 分钟`} />
              <Row label="行程距离" value={`${item.tripDistance.toFixed(1)} 公里`} />
              <Row label="行程时间" value={formatDateTime(item.tripDate)} />
              <Row label="提交时间" value={formatDateTime(item.createdAt)} />
              <Row label="处理状态" value={getLabel(FEEDBACK_STATUS_LABELS, item.status)} />
              <Row label="乘客 ID" value={<code className="text-xs">{item.passengerId}</code>} />
              <Row label="行程 ID" value={<code className="text-xs">{item.tripId}</code>} />
              <Row label="车辆 ID" value={<code className="text-xs">{item.vehicleId}</code>} />
            </section>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
