// Anthropic SDK 封装。Phase 1 只暴露 client；Phase 4 加入 classifyBatch/classifyMissing/generateInsight。
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { prisma } from "@/lib/db";

if (!process.env.ANTHROPIC_API_KEY) {
  // Only warn — allow `npm run build` to succeed without the key set
  console.warn(
    "[ai] ANTHROPIC_API_KEY is not set; AI calls will fail at runtime"
  );
}

export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY ?? "",
});

export const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-6";

// 当前批量分类使用的模型版本标识，区别于 Phase 1 的合成数据标记
export const MODEL_VERSION = "claude-sonnet-4-6-v1";

// ─── Zod schemas ────────────────────────────────────────────────────────────

const CATEGORY_VALUES = [
  "pickup_experience",
  "driving_comfort",
  "route_planning",
  "system_issue",
  "cabin_environment",
  "trust_safety",
  "positive_general",
  "other",
] as const;

const ClassifyItemSchema = z.object({
  feedbackId: z.string().min(1),
  category: z.enum(CATEGORY_VALUES),
  sentiment: z.enum(["positive", "neutral", "negative"]),
  severity: z.enum(["low", "medium", "high", "critical"]),
  issueTags: z.array(z.string()).max(5).default([]),
  confidence: z.number().min(0).max(1),
});
const ClassifyResultSchema = z.object({ results: z.array(ClassifyItemSchema) });
export type ClassifyResult = z.infer<typeof ClassifyItemSchema>;

// ─── Tool schema ─────────────────────────────────────────────────────────────

const CLASSIFY_TOOL = {
  name: "record_classifications",
  description: "为每条乘客反馈输出结构化的 AI 标签。",
  input_schema: {
    type: "object" as const,
    properties: {
      results: {
        type: "array",
        items: {
          type: "object",
          properties: {
            feedbackId: { type: "string" },
            category:   { type: "string", enum: [...CATEGORY_VALUES] as string[] },
            sentiment:  { type: "string", enum: ["positive", "neutral", "negative"] as string[] },
            severity:   { type: "string", enum: ["low", "medium", "high", "critical"] as string[] },
            issueTags:  { type: "array", items: { type: "string" }, maxItems: 5 },
            confidence: { type: "number", minimum: 0, maximum: 1 },
          },
          required: ["feedbackId", "category", "sentiment", "severity", "issueTags", "confidence"] as string[],
        },
      },
    },
    required: ["results"] as string[],
  },
};

const CLASSIFY_SYSTEM_PROMPT = `你是 Robotaxi 乘客反馈分析师。
根据乘客反馈文本、评分（1-5）、城市、渠道，为每条反馈输出：
- category: 8 类枚举（pickup_experience/driving_comfort/route_planning/system_issue/cabin_environment/trust_safety/positive_general/other）
- sentiment: positive/neutral/negative
- severity: low/medium/high/critical（安全问题至少 high，系统故障中重至少 medium）
- issueTags: 0-5 个中文短标签（如 "空调"、"屏幕黑屏"、"绕路"、"急刹"）
- confidence: 0..1 置信度

严格通过 record_classifications 工具返回，不要输出任何自然语言文本。`;

// ─── classifyBatch ────────────────────────────────────────────────────────────

export interface ClassifyInput {
  id: string;
  rating: number;
  feedbackText: string;
  city: string;
  feedbackSource: string;
}

function renderBatchPrompt(rows: ClassifyInput[]): string {
  return rows
    .map(
      (r, i) =>
        `【第${i + 1}条 | id=${r.id}】评分=${r.rating}星 · 城市=${r.city} · 渠道=${r.feedbackSource}\n反馈文本：${r.feedbackText}`
    )
    .join("\n\n");
}

export async function classifyBatch(rows: ClassifyInput[]): Promise<ClassifyResult[]> {
  if (rows.length === 0) return [];
  const msg = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 4000,
    tools: [CLASSIFY_TOOL],
    tool_choice: { type: "tool", name: "record_classifications" },
    system: CLASSIFY_SYSTEM_PROMPT,
    messages: [{ role: "user", content: renderBatchPrompt(rows) }],
  });

  // 不能用 content[0]，Claude 有时会在 tool_use 前输出 text preamble（RESEARCH Pitfall 5）
  const block = msg.content.find((b) => b.type === "tool_use");
  if (!block || block.type !== "tool_use") {
    throw new Error("No tool_use block in response");
  }

  // 防御性回退：将未知 category 值映射为 'other' 再做严格解析（RESEARCH Pitfall 8）
  const raw = block.input as { results?: Array<Record<string, unknown>> };
  const sanitized = {
    results: (raw.results ?? []).map((r) => {
      const cat = r.category;
      if (
        typeof cat !== "string" ||
        !CATEGORY_VALUES.includes(cat as (typeof CATEGORY_VALUES)[number])
      ) {
        return { ...r, category: "other" };
      }
      return r;
    }),
  };

  const parsed = ClassifyResultSchema.parse(sanitized);
  return parsed.results;
}

// ─── classifyMissing ──────────────────────────────────────────────────────────

export interface ClassifyMissingOptions {
  overwriteSeed?: boolean;
  batchSize?: number;
}

export async function classifyMissing(
  opts: ClassifyMissingOptions = {},
): Promise<{ processed: number }> {
  const { overwriteSeed = true, batchSize = 20 } = opts;

  // D-14: 覆盖 Phase 1 合成数据（modelVersion='seed-deterministic-v1'）
  type WhereClause =
    | { OR: ({ enrichment: null } | { enrichment: { modelVersion: string } })[] }
    | { enrichment: null };
  const where: WhereClause = overwriteSeed
    ? {
        OR: [
          { enrichment: null },
          { enrichment: { modelVersion: "seed-deterministic-v1" } },
        ],
      }
    : { enrichment: null };

  const targets = await prisma.feedback.findMany({
    where,
    select: {
      id: true,
      rating: true,
      feedbackText: true,
      city: true,
      feedbackSource: true,
    },
  });

  if (targets.length === 0) return { processed: 0 };

  let processed = 0;
  for (let i = 0; i < targets.length; i += batchSize) {
    const batch = targets.slice(i, i + batchSize).map((t) => ({
      id: t.id,
      rating: t.rating,
      feedbackText: t.feedbackText,
      city: t.city,
      feedbackSource: String(t.feedbackSource),
    }));

    const results = await classifyBatch(batch);

    for (const r of results) {
      // 使用 upsert 而非 create，以覆盖已有的 seed 标注行
      await prisma.aIEnrichment.upsert({
        where: { feedbackId: r.feedbackId },
        update: {
          category: r.category,
          sentiment: r.sentiment,
          severity: r.severity,
          issueTags: r.issueTags,
          confidence: r.confidence,
          modelVersion: MODEL_VERSION,
          processedAt: new Date(),
        },
        create: {
          feedbackId: r.feedbackId,
          category: r.category,
          sentiment: r.sentiment,
          severity: r.severity,
          issueTags: r.issueTags,
          confidence: r.confidence,
          modelVersion: MODEL_VERSION,
        },
      });
      processed += 1;
    }
  }

  return { processed };
}
