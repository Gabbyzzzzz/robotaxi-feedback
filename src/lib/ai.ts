// Anthropic SDK 封装。Phase 1 只暴露 client；Phase 4 加入 classifyBatch/classifyMissing/generateInsight。
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { prisma } from "@/lib/db";
import type { TopIssueItem } from "@/types/dashboard";
import type { Category } from "@prisma/client";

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

// ─── generateInsight ──────────────────────────────────────────────────────────

const GENERATE_INSIGHT_TOOL = {
  name: "deliver_insight",
  description: "输出 Top Issues 的整体摘要、逐项分析与产品建议。",
  input_schema: {
    type: "object" as const,
    properties: {
      overallSummary: { type: "string", description: "2-3 句整体摘要" },
      perIssue: {
        type: "array",
        items: {
          type: "object",
          properties: {
            category: { type: "string" },
            summary:  { type: "string", description: "该问题的 2-4 句专项摘要" },
            quotes:   { type: "array", items: { type: "string" }, minItems: 2, maxItems: 3 },
          },
          required: ["category", "summary", "quotes"] as string[],
        },
      },
      recommendations: {
        type: "array",
        items: {
          type: "object",
          properties: {
            addressesCategory: { type: "string" },
            text: { type: "string", description: "一句可落地的产品动作" },
          },
          required: ["addressesCategory", "text"] as string[],
        },
      },
    },
    required: ["overallSummary", "perIssue", "recommendations"] as string[],
  },
};

const GENERATE_INSIGHT_SYSTEM_PROMPT = `你是 Robotaxi 产品洞察分析师。
根据 Top Issues（已按 Impact Score 排序）和每个 issue 的乘客原声，产出：
1. overallSummary: 2-3 句，概括本期反馈的大局（最严重的问题是什么、情绪趋势）
2. perIssue 每项包含：
   - category: 问题枚举值（严格使用输入的 category 字符串）
   - summary: 2-4 句，解释该问题的典型模式与影响
   - quotes: 从输入引用 2-3 句乘客原声（可轻微精简，但不改变原意）
3. recommendations: 每条对应一个 addressesCategory，给出可落地的一句产品动作

严格通过 deliver_insight 工具返回，不要输出任何自然语言。
重要约束：
- perIssue 和 recommendations 必须以 JSON 数组对象直接输出，不要输出为字符串。
- 任何字段内部的中文引语不要使用英文双引号 " 标注；若需强调，使用中文「」或《》，否则 JSON 会解析失败。`;

const InsightResultSchema = z.object({
  overallSummary: z.string().min(1),
  perIssue: z.array(z.object({
    category: z.string(),
    summary: z.string(),
    quotes: z.array(z.string()).min(1).max(5),  // allow 1..5 defensively; prompt asks for 2-3
  })),
  recommendations: z.array(z.object({
    addressesCategory: z.string(),
    text: z.string(),
  })),
});

export interface GenerateInsightInput {
  topIssues: TopIssueItem[];
  quotesByCategory: Record<string, string[]>;  // Category enum value → 5-8 passenger feedback strings
}
export type GenerateInsightResult = z.infer<typeof InsightResultSchema>;

function renderGeneratePrompt(input: GenerateInsightInput): string {
  const lines: string[] = [];
  lines.push("【Top Issues（按 Impact Score 排序）】");
  for (const t of input.topIssues) {
    lines.push(`- category=${t.category}（${t.categoryLabel}） 频次=${t.frequency} 负评=${t.negativeCount} impactScore=${t.impactScore}`);
  }
  lines.push("");
  lines.push("【各 category 乘客原声样本】");
  for (const [cat, quotes] of Object.entries(input.quotesByCategory)) {
    lines.push(`# ${cat}`);
    for (const q of quotes) lines.push(`  · ${q}`);
  }
  return lines.join("\n");
}

export async function generateInsight(input: GenerateInsightInput): Promise<GenerateInsightResult> {
  const msg = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 4000,
    tools: [GENERATE_INSIGHT_TOOL],
    tool_choice: { type: "tool", name: "deliver_insight" },
    system: GENERATE_INSIGHT_SYSTEM_PROMPT,
    messages: [{ role: "user", content: renderGeneratePrompt(input) }],
  });
  const block = msg.content.find((b) => b.type === "tool_use");
  if (!block || block.type !== "tool_use") {
    throw new Error("No tool_use block in generateInsight response");
  }

  // Defensive coercion: Claude tool_use occasionally returns nested arrays as JSON strings
  // (observed path: perIssue / recommendations). Parse them back before Zod validation.
  // 见 RESEARCH Pitfall 5-bis：嵌套数组 schema 有概率被模型序列化为字符串。
  const rawInput = block.input as Record<string, unknown>;
  const coerced: Record<string, unknown> = { ...rawInput };
  for (const key of ["perIssue", "recommendations"] as const) {
    const v = coerced[key];
    if (typeof v === "string") {
      // Claude 偶尔把嵌套数组序列化为字符串，且中文值里混入未转义的 "..."。
      // 先直接 JSON.parse；失败则尝试"未转义的内层引号修复"后重试。
      const parsed = tryParseJsonWithQuoteRepair(v);
      if (parsed !== undefined) {
        coerced[key] = parsed;
      } else {
        console.error(`[generateInsight] unable to coerce ${key} from string; first 200 chars:`, v.slice(0, 200));
      }
    }
  }
  return InsightResultSchema.parse(coerced);
}

/**
 * Claude tool_use 有时在中文字符串里混入未转义的 ASCII 双引号，导致 JSON.parse 失败。
 * 启发式：找到"在字符串值内部 且不是结构分隔符"的裸 "，替换为中文「」。
 * 失败时返回 undefined，让上层走 Zod 报错。
 */
function tryParseJsonWithQuoteRepair(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    // noop — fall through to repair attempt
  }

  // 修复策略：遍历字符串，跟踪当前是否在字符串字面量内部；
  // 在字符串内部遇到 " 时，如果它不是结束引号（后面紧跟 , } ] : 或空白+结构符），
  // 则视为内嵌未转义引号，替换为中文「。再遇到下一个这种引号替换为」。
  const out: string[] = [];
  let inString = false;
  let escape = false;
  let openBracket = true; // 首个内嵌双引号用 「，下一个用 」，交替
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (!inString) {
      out.push(c);
      if (c === '"') inString = true;
      continue;
    }
    // inString = true
    if (escape) { out.push(c); escape = false; continue; }
    if (c === "\\") { out.push(c); escape = true; continue; }
    if (c === '"') {
      // 向后找下一个非空白字符，如果是结构符（, } ] :）则认为是字符串结束
      let j = i + 1;
      while (j < raw.length && /\s/.test(raw[j])) j++;
      const next = raw[j];
      if (next === "," || next === "}" || next === "]" || next === ":" || next === undefined) {
        out.push('"');
        inString = false;
      } else {
        // 未转义的内嵌双引号：替换为中文「」交替
        out.push(openBracket ? "「" : "」");
        openBracket = !openBracket;
      }
      continue;
    }
    out.push(c);
  }

  try {
    return JSON.parse(out.join(""));
  } catch {
    return undefined;
  }
}

/**
 * 给每个 category 抽样 5-8 条乘客反馈原声。
 * 优先选负评 (rating<=2)；不足再补中性 (rating=3)。
 */
export async function sampleQuotesByCategory(
  categories: Category[],
  perCategory = 6,
): Promise<Record<string, string[]>> {
  const out: Record<string, string[]> = {};
  for (const cat of categories) {
    const negRows = await prisma.feedback.findMany({
      where: {
        rating: { in: [1, 2] },
        enrichment: { category: cat },
      },
      select: { feedbackText: true },
      take: perCategory,
      orderBy: { tripDate: "desc" },
    });
    let quotes = negRows.map((r) => r.feedbackText);
    if (quotes.length < perCategory) {
      const more = await prisma.feedback.findMany({
        where: {
          rating: 3,
          enrichment: { category: cat },
        },
        select: { feedbackText: true },
        take: perCategory - quotes.length,
        orderBy: { tripDate: "desc" },
      });
      quotes = quotes.concat(more.map((r) => r.feedbackText));
    }
    out[cat] = quotes;
  }
  return out;
}
