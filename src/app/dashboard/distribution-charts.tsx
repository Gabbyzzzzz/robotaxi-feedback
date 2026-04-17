"use client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ResponsiveContainer,
  BarChart, Bar,
  XAxis, YAxis, Tooltip, CartesianGrid, Cell,
  PieChart, Pie, Legend,
} from "recharts";
import type { DistributionsResponse, DistributionBucket } from "@/types/dashboard";

interface Props { data: DistributionsResponse | null; loading: boolean; }

// 橙色渐变色阶 — 排名 #1 最深，依次变浅；用于排序类柱状图
const BAR_SHADES = [
  "#CC4F00", // rank #1 — darkest
  "#E65A00",
  "#FF6600", // brand accent
  "#FF7A1F",
  "#FF8F3D",
  "#FFA55C",
  "#FFBB7A",
  "#FFCF9A",
  "#FFDFB8",
  "#FFEAD1", // rank #10 — lightest
];
const BAR_FALLBACK = "#FFEAD1"; // 超出 10 名的兜底浅橙
// 环形图色板 — 以品牌橙为主色，辅以蓝/绿/紫/琥珀/灰以保证切片可区分度
const DONUT_COLORS = [
  "#FF6600", // brand orange — largest slice
  "#1F6FEB", // blue
  "#16A34A", // green
  "#A855F7", // purple
  "#F59E0B", // amber
  "#6B7280", // gray — smallest / "其他"
];

// 水平柱状图（按问题分类、按路线）
function HBarBlock({ title, subtitle, buckets, loading, yAxisWidth = 96 }: {
  title: string; subtitle: string; buckets: DistributionBucket[]; loading: boolean; yAxisWidth?: number;
}) {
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
                <YAxis type="category" dataKey="label" width={yAxisWidth} fontSize={12} />
                <Tooltip />
                <Bar dataKey="count" name="反馈数" radius={[0, 2, 2, 0]}>
                  {buckets.map((b, i) => (
                    <Cell key={b.key} fill={BAR_SHADES[i] ?? BAR_FALLBACK} />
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

// 垂直柱状图（按时段）
function VBarBlock({ title, subtitle, buckets, loading }: {
  title: string; subtitle: string; buckets: DistributionBucket[]; loading: boolean;
}) {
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
              <BarChart data={buckets} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                <XAxis dataKey="label" fontSize={12} tickMargin={8} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Bar dataKey="count" name="反馈数" radius={[2, 2, 0, 0]}>
                  {buckets.map((b, i) => (
                    <Cell key={b.key} fill={BAR_SHADES[i] ?? BAR_FALLBACK} />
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

// 环形图（按城市）
function DonutBlock({ title, subtitle, buckets, loading }: {
  title: string; subtitle: string; buckets: DistributionBucket[]; loading: boolean;
}) {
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
              <PieChart>
                <Pie
                  data={buckets}
                  dataKey="count"
                  nameKey="label"
                  innerRadius="45%"
                  outerRadius="70%"
                  paddingAngle={3}
                >
                  {buckets.map((b, i) => (
                    <Cell key={b.key} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => [v, "反馈数"]} />
                <Legend iconSize={10} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function DistributionCharts({ data, loading }: Props) {
  const isLoading = loading && !data;
  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-4" aria-label="分布图表">
      <HBarBlock title="按问题分类"       subtitle="AI 分类 (category) 分布"    buckets={data?.byCategory ?? []}   loading={isLoading} />
      <DonutBlock title="按城市"          subtitle="反馈来源城市分布"           buckets={data?.byCity ?? []}       loading={isLoading} />
      <HBarBlock title="按路线 (Top 10)"  subtitle="反馈最多的 10 条路线"       buckets={data?.byRoute ?? []}      loading={isLoading} yAxisWidth={140} />
      <VBarBlock title="按时段"           subtitle="早高峰 / 白天 / 晚高峰 / 夜间" buckets={data?.byTimeOfDay ?? []} loading={isLoading} />
    </section>
  );
}
