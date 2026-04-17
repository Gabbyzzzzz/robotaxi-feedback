/**
 * / — Phase 3 Dashboard 首页 (DASH-01..DASH-04 + AIEN-03).
 * page.tsx 是服务器组件，负责 shell + 标题；交互与数据加载在 DashboardClient 中。
 */
import { Suspense } from "react";
import { DashboardClient } from "./dashboard/dashboard-client";

export const metadata = { title: "Dashboard · Robotaxi Feedback Platform" };

export default function Home() {
  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto max-w-screen-2xl px-6 py-5">
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            乘客反馈总量、趋势、分布与 Top Issues 一览
          </p>
        </div>
      </header>
      <Suspense fallback={null}>
        <DashboardClient />
      </Suspense>
    </main>
  );
}
