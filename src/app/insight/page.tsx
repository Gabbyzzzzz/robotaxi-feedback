/**
 * /insight — AI 洞察（Phase 4 INSG-01..04）
 * 服务器组件仅负责 shell + 标题；所有交互与数据加载在 InsightClient 中。
 */
import { Suspense } from "react";
import { InsightClient } from "./insight-client";
import { InsightSubNav } from "./insight-sub-nav";

export const metadata = { title: "AI 洞察 · Robotaxi Feedback Platform" };
export const dynamic = "force-dynamic";

export default function InsightPage() {
  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto max-w-screen-2xl px-6 py-5">
          <h1 className="text-2xl font-semibold tracking-tight">AI 洞察</h1>
        </div>
      </header>
      <InsightSubNav />
      <Suspense fallback={null}>
        <InsightClient />
      </Suspense>
    </main>
  );
}
