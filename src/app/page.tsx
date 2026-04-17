// Phase 1 占位首页。Phase 3 会替换成 Dashboard（指标卡 + 趋势图 + 分布图 + Top Issues）。
export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <h1 className="text-3xl font-semibold tracking-tight">
        Robotaxi Feedback Platform
      </h1>
      <p className="mt-4 text-sm text-zinc-500">
        Phase 1 scaffold ready. Pages arrive in Phase 3.
      </p>
    </main>
  );
}
