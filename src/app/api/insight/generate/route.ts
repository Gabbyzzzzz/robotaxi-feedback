/**
 * POST /api/insight/generate
 * D-07: 单次 Claude 调用产出 overallSummary + perIssue + recommendations。
 * 持久化为 InsightSnapshot 行，返回给前端用于即时渲染。
 */
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { MODEL, generateInsight, sampleQuotesByCategory } from "@/lib/ai";
import { rankTopIssues, type RawGroupedIssue } from "@/app/api/dashboard/dashboard-query";
import type { InsightGenerateResponse } from "@/types/insight";
import type { Category } from "@prisma/client";

export const maxDuration = 60;
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const TOP_LIMIT = 5;

/**
 * 简易重试：Neon pooler 冷启动偶发 "Connection terminated unexpectedly"，
 * 对于幂等读操作做一次重试即可（写操作由 Prisma 独立处理）。
 */
async function withDbRetry<T>(op: () => Promise<T>): Promise<T> {
  try {
    return await op();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/Connection terminated|Connection lost|ECONNRESET/i.test(msg)) {
      await new Promise((r) => setTimeout(r, 500));
      return op();
    }
    throw err;
  }
}

export async function POST(): Promise<NextResponse<InsightGenerateResponse | { error: string }>> {
  try {
    // 1. Top Issues —— 同 /api/dashboard/top-issues，不过 limit 统一为 5
    const [freq, neg] = await withDbRetry(() => Promise.all([
      prisma.aIEnrichment.groupBy({ by: ["category"], _count: { _all: true } }),
      prisma.aIEnrichment.groupBy({
        by: ["category"],
        _count: { _all: true },
        where: { feedback: { rating: { in: [1, 2] } } },
      }),
    ]));
    const negMap = new Map(neg.map((r) => [r.category, r._count._all]));
    const rows: RawGroupedIssue[] = freq.map((r) => ({
      category: r.category,
      frequency: r._count._all,
      negativeCount: negMap.get(r.category) ?? 0,
    }));
    const topIssues = rankTopIssues(rows, TOP_LIMIT);

    if (topIssues.length === 0) {
      return NextResponse.json({ error: "尚无可分析的反馈数据" }, { status: 400 });
    }

    // 2. Quotes per top category
    const quotesByCategory = await sampleQuotesByCategory(
      topIssues.map((t) => t.category as Category),
    );

    // 3. Claude call (D-07: single call)
    const insight = await generateInsight({ topIssues, quotesByCategory });

    // 4. Persist snapshot (INSG-03)
    const snapshot = await prisma.insightSnapshot.create({
      data: {
        filterParams: { limit: TOP_LIMIT, source: "on_demand" },
        topIssues: topIssues as unknown as object,
        summary: JSON.stringify({ overallSummary: insight.overallSummary, perIssue: insight.perIssue }),
        suggestions: JSON.stringify(insight.recommendations),
        modelVersion: MODEL,
      },
    });

    const payload: InsightGenerateResponse = {
      snapshotId: snapshot.id,
      generatedAt: snapshot.generatedAt.toISOString(),
      modelVersion: snapshot.modelVersion,
      topIssues,
      overallSummary: insight.overallSummary,
      perIssue: insight.perIssue,
      recommendations: insight.recommendations,
    };
    return NextResponse.json(payload);
  } catch (err) {
    console.error("[POST /api/insight/generate]", err);
    const message = err instanceof Error ? err.message : "生成洞察失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
