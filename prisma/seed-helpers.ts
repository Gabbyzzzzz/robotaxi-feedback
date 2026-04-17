// prisma/seed-helpers.ts
// 确定性的 Feedback + AIEnrichment 构造器（D-08）
// 所有随机取值都以 slot.slotId 为种子，保证重复运行产出完全一致；
// §4.8 交叉规则在此处再校验一次（Plan 04 已强制，这里是 belt-and-suspenders）。

import { v5 as uuidv5 } from "uuid";
import seedrandom from "seedrandom";
import type {
  Category,
  Sentiment,
  Severity,
  FeedbackSource,
  TimeOfDay,
  Weather,
  FeedbackStatus,
} from "@prisma/client";

// 固定 namespace UUID，用于从 slotId 派生 Feedback / Enrichment 主键。
// 只要 NAMESPACE 不变，slotId 相同就会得到相同 UUID（D-08 + 幂等前提）。
export const NAMESPACE = "6f4e7a82-1c3b-4d20-9f7a-0a1b2c3d4e5f";

/**
 * Plan 04 生成的 distribution-plan.json 中每个条目的形状。
 * 除 slotId 外的字段已经按 §4.8 预先强制；但 fixture 也有可能被手工篡改，
 * 所以 buildEnrichment 仍会重校验。
 */
export type Slot = {
  slotId: string;
  rating: 1 | 2 | 3 | 4 | 5;
  category: Category;
  city: "广州" | "上海" | "北京" | "武汉";
  channel: FeedbackSource;
  timeOfDay: TimeOfDay;
  weather: Weather;
  isFirstRide: boolean;
  sentiment: Sentiment;
  severity: Severity;
  tripDate: string; // ISO string
  // Plan 04 的 distribution-plan.json 还会携带 edgeTags 等字段；此处无需消费
  [extra: string]: unknown;
};

const CITY_PREFIX: Record<Slot["city"], string> = {
  广州: "GZ",
  上海: "SH",
  北京: "BJ",
  武汉: "WH",
};

const ROUTE_PALETTE: Record<Slot["city"], string[]> = {
  广州: [
    "天河城→珠江新城",
    "广州南站→琶洲",
    "白云机场→天河北",
    "北京路→江南西",
    "大学城→小洲村",
  ],
  上海: [
    "虹桥枢纽→静安寺",
    "浦东机场→陆家嘴",
    "徐家汇→人民广场",
    "虹桥火车站→五角场",
    "迪士尼→世纪公园",
  ],
  北京: [
    "亦庄→CBD",
    "北京南站→西二旗",
    "望京→国贸",
    "首都机场→中关村",
    "丰台火车站→通州",
  ],
  武汉: [
    "光谷广场→汉口火车站",
    "武昌火车站→江汉路",
    "武汉站→东湖",
    "天河机场→光谷",
    "楚河汉街→沌口",
  ],
};

/**
 * 每个 Category 的候选 issue_tags 调色板。至少 5 条（除 "other" 兜底外）。
 * AIEnrichment.issue_tags 从这里按 slot 确定性地挑 1-3 个。
 */
export const TAG_PALETTE: Record<Category, string[]> = {
  pickup_experience: [
    "上车点远",
    "停靠位置奇怪",
    "ETA 不准",
    "等车太久",
    "找不到车",
    "接驾绕路",
  ],
  driving_comfort: [
    "急刹车",
    "急加速",
    "决策犹豫",
    "路口停顿久",
    "变道不平稳",
    "起步顿挫",
  ],
  route_planning: [
    "绕路",
    "不走最优路径",
    "路线奇怪",
    "施工路段未规避",
    "导航错误",
  ],
  system_issue: [
    "车辆中途停止",
    "系统卡住",
    "SOS 无响应",
    "突然减速",
    "无法识别障碍物",
    "系统故障弹窗",
  ],
  cabin_environment: [
    "空调太冷",
    "空调太热",
    "车内有异味",
    "屏幕交互卡顿",
    "座椅脏污",
    "提示音过大",
  ],
  trust_safety: [
    "感到害怕",
    "不知道系统在干嘛",
    "异常时无解释",
    "对变道紧张",
    "担心无人驾驶安全",
  ],
  positive_general: [
    "体验新奇",
    "乘坐舒适",
    "安静",
    "整洁",
    "准点",
    "价格合理",
  ],
  other: ["其他", "建议", "疑问"],
};

function rngFor(key: string): () => number {
  return seedrandom(`robotaxi-seed:${key}`);
}

function pickN<T>(arr: readonly T[], n: number, rng: () => number): T[] {
  const copy = [...arr];
  const out: T[] = [];
  for (let i = 0; i < n && copy.length > 0; i++) {
    const idx = Math.floor(rng() * copy.length);
    out.push(copy.splice(idx, 1)[0]!);
  }
  return out;
}

/**
 * 将一个 slot 的元信息 + AI 生成的中文文本组装成 Feedback 的 create input。
 * 所有 per-slot 随机量均以 slot.slotId 作为种子，保证重复运行幂等。
 */
export function buildFeedbackRow(slot: Slot, text: string) {
  const rng = rngFor(slot.slotId);
  const routes = ROUTE_PALETTE[slot.city];
  const route = routes[Math.floor(rng() * routes.length)]!;
  const vehicleN = String(Math.floor(rng() * 200) + 1).padStart(3, "0");
  const tripDuration = 10 + Math.floor(rng() * 51); // 10-60 min
  const tripDistance = +(2 + rng() * 23).toFixed(1); // 2.0-25.0 km
  const tripDate = new Date(slot.tripDate);
  const createdAt = new Date(
    tripDate.getTime() + Math.floor(rng() * 24 * 3600_000),
  );

  return {
    id: uuidv5(slot.slotId, NAMESPACE),
    passengerId: `passenger-${uuidv5("p:" + slot.slotId, NAMESPACE).slice(0, 8)}`,
    tripId: `trip-${uuidv5("t:" + slot.slotId, NAMESPACE).slice(0, 8)}`,
    vehicleId: `vehicle-${CITY_PREFIX[slot.city]}-${vehicleN}`,
    city: slot.city,
    route,
    rating: slot.rating,
    feedbackText: text,
    feedbackSource: slot.channel,
    tripDate,
    tripDuration,
    tripDistance,
    timeOfDay: slot.timeOfDay,
    weather: slot.weather,
    isFirstRide: slot.isFirstRide,
    createdAt,
    status: "pending" as FeedbackStatus,
  };
}

/**
 * 将一个 slot + Feedback 主键组装成 AIEnrichment 的 create input。
 * - 再次校验 §4.8 交叉规则，不合规则直接抛错（belt-and-suspenders）。
 * - confidence 与 issueTags 均为 slot 决定性派生。
 * - modelVersion 固定为 "seed-deterministic-v1"，Phase 4 的批量 AI 调用会用真正的模型名覆盖。
 */
export function buildEnrichment(slot: Slot, feedbackId: string) {
  // §4.8 护栏
  if (
    slot.category === "system_issue" &&
    !(["high", "critical"] as Severity[]).includes(slot.severity)
  ) {
    throw new Error(
      `[seed] cross-rule violated: system_issue must be high/critical, got ${slot.severity} for ${slot.slotId}`,
    );
  }
  if (slot.channel === "gov_complaint" && slot.sentiment !== "negative") {
    throw new Error(
      `[seed] cross-rule violated: gov_complaint must be negative, got ${slot.sentiment} for ${slot.slotId}`,
    );
  }
  if (
    slot.category === "positive_general" &&
    !([4, 5] as number[]).includes(slot.rating)
  ) {
    throw new Error(
      `[seed] cross-rule violated: positive_general must be 4-5★, got ${slot.rating} for ${slot.slotId}`,
    );
  }

  // §4.8 新增：sentiment → severity 一致性约束（修正 distribution-plan 中可能存在的矛盾组合）
  // positive → low only; neutral → low|medium; negative → medium|high|critical
  let severity: Severity = slot.severity;
  if (slot.sentiment === "positive" && severity !== "low") {
    severity = "low";
  } else if (slot.sentiment === "neutral" && (severity === "high" || severity === "critical")) {
    severity = "medium";
  } else if (slot.sentiment === "negative" && severity === "low") {
    severity = "medium";
  }

  const rng = rngFor("e:" + slot.slotId);
  const palette = TAG_PALETTE[slot.category];
  const tagCount = 1 + Math.floor(rng() * 3); // 1-3
  const issueTags = pickN(palette, tagCount, rng);

  // 极端评分（1★ / 5★）→ 高置信；3★ → 低置信；其余中等。
  const base = slot.rating === 1 || slot.rating === 5 ? 0.9 : slot.rating === 3 ? 0.78 : 0.85;
  const confidence = +(base + rng() * 0.08).toFixed(3);

  // processedAt 在过去 24h 内，给趋势图提供一点时间随机性。
  const processedAt = new Date(Date.now() - Math.floor(rng() * 86_400_000));

  return {
    id: uuidv5("e:" + slot.slotId, NAMESPACE),
    feedbackId,
    category: slot.category,
    sentiment: slot.sentiment,
    severity,
    issueTags,
    confidence,
    modelVersion: "seed-deterministic-v1",
    processedAt,
  };
}
