"use client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ResponsiveContainer, ComposedChart, Area, Line,
  XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from "recharts";
import type { TrendPoint, TrendResponse } from "@/types/dashboard";

interface Props { data: TrendResponse | null; loading: boolean; }

interface WeekPoint { week: string; count: number; avgRating: number; }

// 将日粒度数据聚合为周粒度（周一为每周起点）
function aggregateByWeek(points: TrendPoint[]): WeekPoint[] {
  const map = new Map<string, { count: number; ratingSum: number; ratingN: number }>();
  for (const p of points) {
    const d = new Date(p.date);
    const dow = d.getDay(); // 0=Sun
    const diff = dow === 0 ? -6 : 1 - dow;
    const mon = new Date(d);
    mon.setDate(d.getDate() + diff);
    const key = mon.toISOString().slice(0, 10);
    const entry = map.get(key) ?? { count: 0, ratingSum: 0, ratingN: 0 };
    entry.count += p.count;
    if (p.count > 0) { entry.ratingSum += p.avgRating * p.count; entry.ratingN += p.count; }
    map.set(key, entry);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, v]) => ({
      week: key.slice(5), // "MM-DD"
      count: v.count,
      avgRating: v.ratingN > 0 ? Number((v.ratingSum / v.ratingN).toFixed(2)) : 0,
    }));
}

export function TrendChart({ data, loading }: Props) {
  const weekly = aggregateByWeek(data?.points ?? []);
  return (
    <Card className="shadow-sm">
      <CardHeader>
        <CardTitle className="text-base">近 90 天反馈趋势（按周）</CardTitle>
        <CardDescription>反馈量（面积）与平均评分（线）双序列</CardDescription>
      </CardHeader>
      <CardContent>
        {loading && !data ? (
          <p className="text-sm text-muted-foreground">加载中…</p>
        ) : weekly.length === 0 ? (
          <p className="text-sm text-muted-foreground">暂无数据</p>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={weekly} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="volGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FF6600" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#FF6600" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="week" fontSize={12} tickMargin={8} />
                <YAxis yAxisId="count" allowDecimals={false} fontSize={12} />
                <YAxis yAxisId="rating" orientation="right" domain={[0, 5]} fontSize={12} />
                <Tooltip />
                <Legend />
                <Area
                  yAxisId="count"
                  type="monotone"
                  dataKey="count"
                  name="反馈量"
                  stroke="#FF6600"
                  strokeWidth={2}
                  fill="url(#volGradient)"
                />
                <Line yAxisId="rating" type="monotone" dataKey="avgRating" name="平均评分" stroke="#111827" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
