"use client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { MetricsResponse } from "@/types/dashboard";

interface Props { metrics: MetricsResponse | null; loading: boolean; }

function formatPercent(n: number): string {
  return `${(n * 100).toFixed(1)}%`;
}

export function MetricCards({ metrics, loading }: Props) {
  const cards = [
    { title: "反馈总数",   desc: "全部乘客反馈条数",          value: metrics ? metrics.totalCount.toString() : "—" },
    { title: "平均评分",   desc: "全量反馈平均星级 (1-5)",     value: metrics ? metrics.avgRating.toFixed(2) : "—" },
    { title: "好评率",     desc: "4-5 星反馈占比",            value: metrics ? formatPercent(metrics.positiveRate) : "—" },
    { title: "差评率",     desc: "1-2 星反馈占比",            value: metrics ? formatPercent(metrics.negativeRate) : "—" },
  ];
  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Dashboard 指标卡">
      {cards.map((c) => (
        <Card key={c.title} className="shadow-sm bg-orange-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{c.title}</CardTitle>
            <CardDescription className="text-xs">{c.desc}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold tracking-tight">{loading && !metrics ? "加载中…" : c.value}</div>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
