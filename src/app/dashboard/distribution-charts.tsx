"use client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell,
} from "recharts";
import type { DistributionsResponse, DistributionBucket } from "@/types/dashboard";

interface Props { data: DistributionsResponse | null; loading: boolean; }

const ACCENT = "#FF6600";
const NEUTRAL = "#6B7280";

function DistBlock({
  title, subtitle, buckets, loading,
}: { title: string; subtitle: string; buckets: DistributionBucket[]; loading: boolean }) {
  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="text-sm text-muted-foreground">加载中…</p>
        ) : buckets.length === 0 ? (
          <p className="text-sm text-muted-foreground">暂无数据</p>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={buckets} layout="vertical" margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
                <XAxis type="number" allowDecimals={false} fontSize={12} />
                <YAxis type="category" dataKey="label" width={96} fontSize={12} />
                <Tooltip />
                <Bar dataKey="count" name="反馈数" radius={[0, 2, 2, 0]}>
                  {buckets.map((b, i) => (
                    <Cell key={b.key} fill={i === 0 ? ACCENT : NEUTRAL} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function DistributionCharts({ data, loading }: Props) {
  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-4" aria-label="分布图表">
      <DistBlock title="按问题分类"    subtitle="AI 分类 (category) 分布"    buckets={data?.byCategory ?? []}   loading={loading && !data} />
      <DistBlock title="按城市"       subtitle="反馈来源城市分布"           buckets={data?.byCity ?? []}       loading={loading && !data} />
      <DistBlock title="按路线 (Top 10)" subtitle="反馈最多的 10 条路线"      buckets={data?.byRoute ?? []}      loading={loading && !data} />
      <DistBlock title="按时段"       subtitle="morning_peak / daytime / evening_peak / night" buckets={data?.byTimeOfDay ?? []} loading={loading && !data} />
    </section>
  );
}
