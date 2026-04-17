"use client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ResponsiveContainer, ComposedChart, Bar, Line,
  XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from "recharts";
import type { TrendResponse } from "@/types/dashboard";

interface Props { data: TrendResponse | null; loading: boolean; }

// 90 天跨度 X 轴每 15 天显示一个刻度，避免拥挤
function xAxisFormatter(value: string, index: number): string {
  if (index % 15 !== 0) return "";
  // "2026-04-17" -> "04-17"
  return value.slice(5);
}

export function TrendChart({ data, loading }: Props) {
  const points = data?.points ?? [];
  return (
    <Card className="shadow-sm">
      <CardHeader>
        <CardTitle className="text-base">近 90 天反馈趋势</CardTitle>
        <CardDescription>反馈量（柱）与平均评分（线）双序列</CardDescription>
      </CardHeader>
      <CardContent>
        {loading && !data ? (
          <p className="text-sm text-muted-foreground">加载中…</p>
        ) : points.length === 0 ? (
          <p className="text-sm text-muted-foreground">暂无数据</p>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={points} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" tickFormatter={xAxisFormatter} fontSize={12} tickMargin={8} />
                <YAxis yAxisId="count" allowDecimals={false} fontSize={12} />
                <YAxis yAxisId="rating" orientation="right" domain={[0, 5]} fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar yAxisId="count" dataKey="count" name="反馈量" fill="#FF6600" radius={[2, 2, 0, 0]} />
                <Line yAxisId="rating" type="monotone" dataKey="avgRating" name="平均评分" stroke="#111827" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
