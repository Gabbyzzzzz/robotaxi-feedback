"use client";
import { useDashboardData } from "./use-dashboard-data";
import { MetricCards } from "./metric-cards";
import { TrendChart } from "./trend-chart";
import { DistributionCharts } from "./distribution-charts";
import { TopIssuesPreview } from "./top-issues-preview";

export function DashboardClient() {
  const { data, loading, error } = useDashboardData();

  return (
    <div className="mx-auto max-w-screen-2xl px-6 py-6 space-y-6">
      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 text-red-700 px-4 py-3 text-sm">
          加载失败：{error}。请刷新页面或检查后端连接。
        </div>
      ) : null}

      <MetricCards metrics={data.metrics} loading={loading} />

      <TrendChart data={data.trend} loading={loading} />

      <DistributionCharts data={data.distributions} loading={loading} />

      <TopIssuesPreview data={data.topIssues} loading={loading} />
    </div>
  );
}
