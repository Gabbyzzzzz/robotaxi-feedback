/**
 * /feedback — Phase 2 Feedback List 页面 (LIST-01..LIST-05; detail Sheet 在 plan 02-03 接入)。
 * page.tsx 是服务器组件，负责页面 shell；交互逻辑在客户端组件 FeedbackListClient 中。
 */
import { Suspense } from "react";
import { FeedbackListClient } from "./feedback-list-client";

export const metadata = { title: "反馈列表 · Robotaxi Feedback Platform" };

export default function FeedbackPage() {
  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto max-w-screen-2xl px-6 py-5">
          <h1 className="text-2xl font-semibold tracking-tight">反馈列表</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            浏览、筛选并查看每一条乘客反馈与 AI 标注结果
          </p>
        </div>
      </header>
      <Suspense fallback={null}>
        <FeedbackListClient />
      </Suspense>
    </main>
  );
}
