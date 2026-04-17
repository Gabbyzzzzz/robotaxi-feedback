// prisma/generate-feedback-texts.ts
// 生成 150 条反馈的分布方案 + 使用 Claude API 生成中文反馈文本。
// 分布规则见 docs/DATA-SCHEMA.md §4.2-§4.8，文本风格见 §4.9。
// 决策引用：D-05（Claude API 生成文本）、D-06（分批 25 条）、D-07（幂等缓存）。
//
// 执行命令：npm run seed:texts
// 成本估算：150 条 × ~200 token ≈ 30k 输出 token + ~10k 输入 token，
//            在 claude-sonnet-4-6 价位下总成本远低于 $1。
// 幂等性：若 prisma/fixtures/feedback-texts.json 已覆盖全部 150 个 slot，则跳过 API 调用。

import { config } from "dotenv";

// dotenv must load before any SDK client is constructed
config({ path: ".env.local" });

import Anthropic from "@anthropic-ai/sdk";
import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import seedrandom from "seedrandom";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-6";

// ---------------------------------------------------------------------------
// 常量与类型
// ---------------------------------------------------------------------------

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const FIXTURES_DIR = path.join(__dirname, "fixtures");
const DISTRIBUTION_PATH = path.join(FIXTURES_DIR, "distribution-plan.json");
const TEXTS_PATH = path.join(FIXTURES_DIR, "feedback-texts.json");
const RNG_SEED = "robotaxi-v1";
const TOTAL = 150;
const BATCH_SIZE = 25;
const MAX_BATCH_RETRIES = 2;

type Rating = 1 | 2 | 3 | 4 | 5;
type Category =
  | "driving_comfort"
  | "pickup_experience"
  | "route_planning"
  | "trust_safety"
  | "system_issue"
  | "cabin_environment"
  | "positive_general"
  | "other";
type City = "广州" | "上海" | "北京" | "武汉";
type Channel =
  | "app_rating"
  | "customer_service"
  | "social_media"
  | "gov_complaint";
type TimeOfDay = "morning_peak" | "daytime" | "evening_peak" | "night";
type Weather = "sunny" | "cloudy" | "rainy" | "foggy";
type Sentiment = "positive" | "neutral" | "negative";
type Severity = "low" | "medium" | "high" | "critical";
type EdgeTag =
  | "bad_weather"
  | "emergency"
  | "with_children_or_elderly"
  | "construction";

interface Slot {
  slotId: string;
  rating: Rating;
  category: Category;
  city: City;
  channel: Channel;
  timeOfDay: TimeOfDay;
  weather: Weather;
  isFirstRide: boolean;
  sentiment: Sentiment;
  severity: Severity;
  tripDate: string; // ISO string
  edgeTags: EdgeTag[];
}

// ---------------------------------------------------------------------------
// 目标分布（§4.2-§4.6）
// ---------------------------------------------------------------------------

// §4.2 评分：5=25%, 4=20%, 3=25%, 2=18%, 1=12%，共 150
const RATING_COUNTS: Record<Rating, number> = { 5: 38, 4: 30, 3: 38, 2: 27, 1: 17 };

// §4.3 category：合计 150
const CATEGORY_COUNTS: Record<Category, number> = {
  driving_comfort: 42,
  pickup_experience: 30,
  route_planning: 22,
  trust_safety: 18,
  system_issue: 12,
  cabin_environment: 10,
  positive_general: 15,
  other: 1,
};

// §4.4 城市
const CITY_COUNTS: Record<City, number> = {
  广州: 45,
  上海: 38,
  北京: 37,
  武汉: 30,
};

// §4.5 渠道
const CHANNEL_COUNTS: Record<Channel, number> = {
  app_rating: 97,
  customer_service: 30,
  social_media: 15,
  gov_complaint: 8,
};

// §4.6 时段
const TIME_COUNTS: Record<TimeOfDay, number> = {
  morning_peak: 38,
  daytime: 45,
  evening_peak: 45,
  night: 22,
};

// §4.8 未固定天气比例，因此按"合理代理"取值（在脚本注释中说明）：
// 晴朗 50%、多云 25%、雨 17%、雾 8% — 合计 150（75/37/25/13）
const WEATHER_COUNTS: Record<Weather, number> = {
  sunny: 75,
  cloudy: 37,
  rainy: 25,
  foggy: 13,
};

// is_first_ride：约 20% 为 true（30/150）
const FIRST_RIDE_COUNT = 30;

// ---------------------------------------------------------------------------
// 种子随机：mulberry32 via seedrandom — 保证 RNG_SEED 固定 → 结果可重现
// ---------------------------------------------------------------------------

const rng = seedrandom(RNG_SEED);

function randomInt(maxExclusive: number): number {
  return Math.floor(rng() * maxExclusive);
}

function shuffle<T>(items: T[]): T[] {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickWithBias<T extends string>(
  quota: Record<T, number>,
  allowed: T[]
): T | null {
  // 在满足 allowed 过滤后，挑选"剩余配额最多"的候选；若并列，采用加权随机避免偏态。
  const candidates = allowed.filter((k) => (quota[k] ?? 0) > 0);
  if (candidates.length === 0) return null;
  const weights = candidates.map((k) => quota[k]);
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i];
    if (r <= 0) return candidates[i];
  }
  return candidates[candidates.length - 1];
}

// ---------------------------------------------------------------------------
// Part A — 构建分布方案（确定性 + §4.8 交叉约束）
// ---------------------------------------------------------------------------

function buildRatingPool(): Rating[] {
  const pool: Rating[] = [];
  const ratings: Rating[] = [1, 2, 3, 4, 5];
  for (const rating of ratings) {
    for (let i = 0; i < RATING_COUNTS[rating]; i++) pool.push(rating);
  }
  return shuffle(pool);
}

function categoryAllowedForRating(rating: Rating): Category[] {
  // §4.8 约束：
  //  - positive_general 仅限 4-5 分
  //  - system_issue 仅限 1-2 分
  const all: Category[] = [
    "driving_comfort",
    "pickup_experience",
    "route_planning",
    "trust_safety",
    "system_issue",
    "cabin_environment",
    "positive_general",
    "other",
  ];
  return all.filter((c) => {
    if (c === "positive_general") return rating === 4 || rating === 5;
    if (c === "system_issue") return rating === 1 || rating === 2;
    return true;
  });
}

function deriveSentiment(rating: Rating, channel: Channel): Sentiment {
  if (channel === "gov_complaint") return "negative";
  if (rating <= 2) return "negative";
  if (rating === 3) return "neutral";
  return "positive";
}

function deriveSeverity(
  rating: Rating,
  category: Category,
  weather: Weather
): Severity {
  if (category === "system_issue") {
    return rng() < 0.4 ? "critical" : "high";
  }
  if (category === "trust_safety") {
    const r = rng();
    if (r < 0.6) return "high";
    if (r < 0.9) return "medium";
    return "critical";
  }
  if (
    category === "driving_comfort" &&
    (weather === "rainy" || weather === "foggy")
  ) {
    return rng() < 0.7 ? "high" : "critical";
  }
  if (category === "positive_general") return "low";
  // 其余按 rating 推断
  if (rating === 1) return rng() < 0.7 ? "high" : "critical";
  if (rating === 2) return rng() < 0.6 ? "medium" : "high";
  if (rating === 3) return rng() < 0.5 ? "low" : "medium";
  return "low";
}

function randomTripDateISO(): string {
  // 最近 90 天内任意时间
  const now = Date.now();
  const ninetyDays = 90 * 24 * 60 * 60 * 1000;
  const offset = randomInt(ninetyDays);
  return new Date(now - offset).toISOString();
}

function computeEdgeTags(slot: Slot): EdgeTag[] {
  const tags: EdgeTag[] = [];
  if (
    (slot.weather === "rainy" || slot.weather === "foggy") &&
    slot.category === "driving_comfort"
  ) {
    tags.push("bad_weather");
  }
  if (slot.category === "system_issue") {
    tags.push("emergency");
  }
  return tags;
}

function assignCategoriesToRatings(ratingPool: Rating[]): Category[] {
  // 约束：positive_general 只能给 rating 4-5；system_issue 只能给 rating 1-2。
  // 策略：先把"受限"类别优先分到各自允许的 rating 槽位（按池中位置分散），
  // 再把剩余"自由"类别按加权随机填充。返回与 ratingPool 一一对应的 category 数组。
  const result: Array<Category | null> = new Array(ratingPool.length).fill(null);
  const catQuota: Record<Category, number> = { ...CATEGORY_COUNTS };

  // 受限类别 → 允许的 rating 集合
  const restricted: Array<{ cat: Category; allowed: Set<Rating> }> = [
    { cat: "positive_general", allowed: new Set<Rating>([4, 5]) },
    { cat: "system_issue", allowed: new Set<Rating>([1, 2]) },
  ];

  // 收集每个 rating 的索引位置并做确定性洗牌
  const idxByRating: Record<number, number[]> = {};
  ratingPool.forEach((r, i) => {
    (idxByRating[r] ??= []).push(i);
  });
  for (const k of Object.keys(idxByRating)) {
    idxByRating[Number(k)] = shuffle(idxByRating[Number(k)]);
  }

  // 1) 先满足受限类别
  for (const { cat, allowed } of restricted) {
    let need = catQuota[cat];
    // 按允许的 rating（顺序遍历）抽取索引
    const allowedRatings = Array.from(allowed);
    let ri = 0;
    while (need > 0) {
      const rating = allowedRatings[ri % allowedRatings.length];
      const bucket = idxByRating[rating];
      // 找出该 rating 下首个未分配的位置
      const idxPos = bucket.findIndex((i) => result[i] === null);
      if (idxPos < 0) {
        ri++;
        // 所有允许 rating 都没剩余槽位（不应发生，受限总数 <= allowed 总和）
        if (ri > allowedRatings.length * 2) {
          throw new Error(
            `受限类别 ${cat} 无法全部分配：need=${need}`
          );
        }
        continue;
      }
      const slotIdx = bucket[idxPos];
      result[slotIdx] = cat;
      catQuota[cat] -= 1;
      need -= 1;
      ri++;
    }
  }

  // 2) 再填充自由类别
  const freeCats: Category[] = [
    "driving_comfort",
    "pickup_experience",
    "route_planning",
    "trust_safety",
    "cabin_environment",
    "other",
  ];
  for (let i = 0; i < ratingPool.length; i++) {
    if (result[i] !== null) continue;
    const rating = ratingPool[i];
    // 自由类别对 rating 无硬约束
    const picked = pickWithBias(
      catQuota,
      freeCats.filter((c) => catQuota[c] > 0)
    );
    if (!picked) {
      // 极端情况下，剩余只剩"受限"类别但又不允许 — 不应发生，留作保险
      throw new Error(
        `槽位 ${i} 无可分配 category（rating=${rating}），剩余配额=${JSON.stringify(catQuota)}`
      );
    }
    result[i] = picked;
    catQuota[picked] -= 1;
  }

  return result as Category[];
}

function assignChannelsToRatings(ratingPool: Rating[]): Channel[] {
  // 约束：gov_complaint 仅允许 rating 1-2（§4.8）。
  // 策略：先把 gov_complaint 配额全部放入 rating 1-2 的槽位，再把其余渠道按加权
  // 随机填充剩余位置。返回与 ratingPool 一一对应的 channel 数组。
  const result: Array<Channel | null> = new Array(ratingPool.length).fill(null);
  const chanQuota: Record<Channel, number> = { ...CHANNEL_COUNTS };

  // 收集 rating 1-2 的索引并洗牌
  const lowRatingIdx = shuffle(
    ratingPool
      .map((r, i) => (r <= 2 ? i : -1))
      .filter((i) => i >= 0)
  );

  // 1) gov_complaint 优先分到 rating 1-2
  let gov = chanQuota.gov_complaint;
  let cursor = 0;
  while (gov > 0 && cursor < lowRatingIdx.length) {
    result[lowRatingIdx[cursor++]] = "gov_complaint";
    chanQuota.gov_complaint -= 1;
    gov -= 1;
  }
  if (gov > 0) {
    throw new Error(`gov_complaint 未分配完：剩 ${gov}`);
  }

  // 2) 其余槽位按加权随机填充剩余渠道
  const otherChans: Channel[] = [
    "app_rating",
    "customer_service",
    "social_media",
  ];
  for (let i = 0; i < ratingPool.length; i++) {
    if (result[i] !== null) continue;
    const picked = pickWithBias(
      chanQuota,
      otherChans.filter((c) => chanQuota[c] > 0)
    );
    if (!picked) throw new Error(`槽位 ${i} 无可分配 channel`);
    result[i] = picked;
    chanQuota[picked] -= 1;
  }

  return result as Channel[];
}

function buildDistributionPlan(): Slot[] {
  // 1. 先生成评分池并洗牌
  const ratingPool = buildRatingPool();

  // 2. 预分配 category / channel 到每个 rating 槽位（满足 §4.8 硬约束）
  const categoryAssignments = assignCategoriesToRatings(ratingPool);
  const channelAssignments = assignChannelsToRatings(ratingPool);

  // 3. 初始化剩余配额（可变拷贝）
  const cityQuota: Record<City, number> = { ...CITY_COUNTS };
  const timeQuota: Record<TimeOfDay, number> = { ...TIME_COUNTS };
  const weatherQuota: Record<Weather, number> = { ...WEATHER_COUNTS };

  const slots: Slot[] = [];

  // 4. 逐槽分配剩余字段
  for (let i = 0; i < TOTAL; i++) {
    const rating = ratingPool[i];
    const category = categoryAssignments[i];
    const channel = channelAssignments[i];

    // city、timeOfDay、weather：按剩余配额加权抽样
    const city = pickWithBias(cityQuota, Object.keys(cityQuota) as City[]);
    if (!city) throw new Error(`槽位 ${i} 无可分配 city`);
    cityQuota[city] -= 1;

    const timeOfDay = pickWithBias(
      timeQuota,
      Object.keys(timeQuota) as TimeOfDay[]
    );
    if (!timeOfDay) throw new Error(`槽位 ${i} 无可分配 timeOfDay`);
    timeQuota[timeOfDay] -= 1;

    const weather = pickWithBias(
      weatherQuota,
      Object.keys(weatherQuota) as Weather[]
    );
    if (!weather) throw new Error(`槽位 ${i} 无可分配 weather`);
    weatherQuota[weather] -= 1;

    const sentiment = deriveSentiment(rating, channel);
    const severity = deriveSeverity(rating, category, weather);

    const slot: Slot = {
      slotId: `slot-${String(i + 1).padStart(3, "0")}`,
      rating,
      category,
      city,
      channel,
      timeOfDay,
      weather,
      isFirstRide: false,
      sentiment,
      severity,
      tripDate: randomTripDateISO(),
      edgeTags: [],
    };
    slots.push(slot);
  }

  // 4. 分配 is_first_ride：先按 30 个均匀抽取，再对 trust_safety 做 60% 偏置提升
  assignFirstRide(slots);

  // 5. 计算 edgeTags（供 prompt 使用）
  for (const slot of slots) {
    slot.edgeTags = computeEdgeTags(slot);
  }

  // 6. 强制覆盖边缘场景（§4.9）：
  //    - 至少 2 条 emergency（已由 system_issue=12 条保证）
  //    - 至少 2 条 with_children_or_elderly
  //    - 至少 2 条 construction
  enforceEdgeCaseCoverage(slots);

  // 7. 校验
  assertPlanValid(slots);
  return slots;
}

function assignFirstRide(slots: Slot[]) {
  // 目标：30 个 true。优先 trust_safety 中按 60% 概率设 true（§4.8），
  // 然后在剩余空位上随机补齐到 30。
  const trustIdx = slots
    .map((s, i) => (s.category === "trust_safety" ? i : -1))
    .filter((i) => i >= 0);

  let trueCount = 0;
  for (const i of trustIdx) {
    if (rng() < 0.6) {
      slots[i].isFirstRide = true;
      trueCount++;
    }
  }

  // 在非 trust_safety 槽位中随机补齐
  const remaining = Math.max(0, FIRST_RIDE_COUNT - trueCount);
  const otherIdx = shuffle(
    slots
      .map((s, i) => (!s.isFirstRide && s.category !== "trust_safety" ? i : -1))
      .filter((i) => i >= 0)
  );
  for (let k = 0; k < remaining && k < otherIdx.length; k++) {
    slots[otherIdx[k]].isFirstRide = true;
  }

  // 若因 trust_safety 偏置过高超出 30，裁剪 trust_safety 外的 true 到合适数量
  // （实际中 trust_safety 上限 18，60% ≈ 10，不会超出 30，这里只做保险）
  while (slots.filter((s) => s.isFirstRide).length > FIRST_RIDE_COUNT) {
    const candidates = slots
      .map((s, i) => (s.isFirstRide && s.category !== "trust_safety" ? i : -1))
      .filter((i) => i >= 0);
    if (candidates.length === 0) break;
    slots[candidates[candidates.length - 1]].isFirstRide = false;
  }
}

function enforceEdgeCaseCoverage(slots: Slot[]) {
  // with_children_or_elderly：在 pickup_experience / driving_comfort 中选前 2 条标记
  const kidCandidates = slots.filter(
    (s) =>
      (s.category === "pickup_experience" ||
        s.category === "driving_comfort") &&
      !s.edgeTags.includes("with_children_or_elderly")
  );
  for (let k = 0; k < 2 && k < kidCandidates.length; k++) {
    kidCandidates[k].edgeTags.push("with_children_or_elderly");
  }

  // construction：在 route_planning 中选前 2 条标记
  const consCandidates = slots.filter(
    (s) => s.category === "route_planning" && !s.edgeTags.includes("construction")
  );
  for (let k = 0; k < 2 && k < consCandidates.length; k++) {
    consCandidates[k].edgeTags.push("construction");
  }

  // bad_weather：确保 driving_comfort + (rainy|foggy) 至少 4 条带标签
  const badWeatherSlots = slots.filter(
    (s) =>
      s.category === "driving_comfort" &&
      (s.weather === "rainy" || s.weather === "foggy")
  );
  for (const s of badWeatherSlots) {
    if (!s.edgeTags.includes("bad_weather")) s.edgeTags.push("bad_weather");
  }
}

function assertPlanValid(slots: Slot[]) {
  if (slots.length !== TOTAL) {
    throw new Error(`expected ${TOTAL} slots, got ${slots.length}`);
  }

  // rating 分布（±2 容差）
  const ratingCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const s of slots) ratingCounts[s.rating]++;
  for (const k of [1, 2, 3, 4, 5] as Rating[]) {
    const diff = Math.abs(ratingCounts[k] - RATING_COUNTS[k]);
    if (diff > 2) {
      throw new Error(
        `rating ${k} count off: got ${ratingCounts[k]}, want ${RATING_COUNTS[k]}`
      );
    }
  }

  // 城市 / 渠道 / 时段分布（±2）
  const countBy = <T extends string>(key: (s: Slot) => T): Record<string, number> => {
    const m: Record<string, number> = {};
    for (const s of slots) {
      const k = key(s);
      m[k] = (m[k] ?? 0) + 1;
    }
    return m;
  };
  const ccounts = countBy<City>((s) => s.city);
  (Object.keys(CITY_COUNTS) as City[]).forEach((k) => {
    if (Math.abs((ccounts[k] ?? 0) - CITY_COUNTS[k]) > 2) {
      throw new Error(
        `city ${k} count off: got ${ccounts[k]}, want ${CITY_COUNTS[k]}`
      );
    }
  });
  const chcounts = countBy<Channel>((s) => s.channel);
  (Object.keys(CHANNEL_COUNTS) as Channel[]).forEach((k) => {
    if (Math.abs((chcounts[k] ?? 0) - CHANNEL_COUNTS[k]) > 2) {
      throw new Error(
        `channel ${k} count off: got ${chcounts[k]}, want ${CHANNEL_COUNTS[k]}`
      );
    }
  });
  const tcounts = countBy<TimeOfDay>((s) => s.timeOfDay);
  (Object.keys(TIME_COUNTS) as TimeOfDay[]).forEach((k) => {
    if (Math.abs((tcounts[k] ?? 0) - TIME_COUNTS[k]) > 2) {
      throw new Error(
        `timeOfDay ${k} count off: got ${tcounts[k]}, want ${TIME_COUNTS[k]}`
      );
    }
  });

  // §4.8 交叉约束硬校验
  for (const s of slots) {
    if (s.channel === "gov_complaint" && !(s.rating === 1 || s.rating === 2)) {
      throw new Error(`cross-rule: gov_complaint rating must be 1/2, got ${s.rating} (${s.slotId})`);
    }
    if (s.channel === "gov_complaint" && s.sentiment !== "negative") {
      throw new Error(`cross-rule: gov_complaint sentiment must be negative (${s.slotId})`);
    }
    if (s.category === "system_issue") {
      if (!(s.rating === 1 || s.rating === 2)) {
        throw new Error(`cross-rule: system_issue rating must be 1/2 (${s.slotId})`);
      }
      if (!(s.severity === "high" || s.severity === "critical")) {
        throw new Error(`cross-rule: system_issue severity must be high/critical (${s.slotId})`);
      }
    }
    if (s.category === "positive_general") {
      if (!(s.rating === 4 || s.rating === 5)) {
        throw new Error(`cross-rule: positive_general rating must be 4/5 (${s.slotId})`);
      }
      if (s.sentiment !== "positive") {
        throw new Error(`cross-rule: positive_general sentiment must be positive (${s.slotId})`);
      }
    }
    if (
      s.category === "driving_comfort" &&
      (s.weather === "rainy" || s.weather === "foggy") &&
      !(s.severity === "high" || s.severity === "critical")
    ) {
      throw new Error(
        `cross-rule: driving_comfort + ${s.weather} severity must be >= high (${s.slotId})`
      );
    }
    // sentiment 与 rating 的严格对应
    if (s.rating <= 2 && s.sentiment !== "negative") {
      throw new Error(`cross-rule: rating ${s.rating} sentiment must be negative (${s.slotId})`);
    }
    if (s.rating === 3 && s.sentiment !== "neutral") {
      throw new Error(`cross-rule: rating 3 sentiment must be neutral (${s.slotId})`);
    }
    if (s.rating >= 4 && s.sentiment !== "positive") {
      throw new Error(`cross-rule: rating ${s.rating} sentiment must be positive (${s.slotId})`);
    }
  }
}

// ---------------------------------------------------------------------------
// Part B — 分批调用 Claude API 生成中文反馈文本（D-06）
// ---------------------------------------------------------------------------

type TextMap = Record<string, string>;

function loadExistingTexts(): TextMap {
  if (!existsSync(TEXTS_PATH)) return {};
  try {
    const raw = readFileSync(TEXTS_PATH, "utf8");
    const parsed = JSON.parse(raw) as TextMap;
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

const SYSTEM_PROMPT = `你是一名 Robotaxi 乘客反馈写手。为每个给定的"反馈槽位"写一条真实、自然的中文反馈（15-80 字）。

严格规则：
1) 语气与评分匹配：1-2 分明显不满；3 分中性、矛盾（"还行但也没什么惊喜"）；4-5 分正面。
2) 内容必须贴合 category：
   - driving_comfort：提及急刹/颠簸/犹豫/变道生硬
   - pickup_experience：提及上车点/找不到车/等车/停靠位置
   - route_planning：提及绕路/路线奇怪/不走最优路径
   - system_issue：提及故障/卡住/SOS/突然停车/屏幕黑屏
   - cabin_environment：提及空调/整洁/屏幕/气味
   - trust_safety：提及害怕/不懂系统在干嘛/不安全感
   - positive_general：纯正面无具体问题
   - other：杂项
3) 场景要真实：可提城市、天气、时段、行程细节；禁止"体验很好/体验很差"这类模板化开头。
4) 被标记为特殊 context（bad_weather / emergency / with_children_or_elderly / construction）的槽位必须体现该 context：
   - bad_weather → 提雨、雾、大雾、暴雨等
   - emergency → 提紧急/故障/SOS/卡住/停在路中间
   - with_children_or_elderly → 提带孩子、带老人、带娃
   - construction → 提施工、绕路
5) 长度 15-80 字；不要分段；不要出现换行；不要 emoji。
6) 只输出 JSON 数组：[{"slotId":"slot-001","text":"..."}, ...]。不要任何多余解释、Markdown 代码块或前后缀。`;

function renderBatchUserPrompt(batch: Slot[]): string {
  const lines = batch.map((s) => {
    const tags = s.edgeTags.length > 0 ? ` | MUST_CONTEXT: ${s.edgeTags.join(",")}` : "";
    return `- ${s.slotId} | rating=${s.rating} | category=${s.category} | city=${s.city} | channel=${s.channel} | time=${s.timeOfDay} | weather=${s.weather} | first_ride=${s.isFirstRide} | sentiment=${s.sentiment}${tags}`;
  });
  return [
    "请为以下 " + batch.length + " 个反馈槽位各写一条中文反馈：",
    "",
    ...lines,
    "",
    '再次提醒：只返回 JSON 数组，例如 [{"slotId":"slot-001","text":"..."}, ...]，每条 15-80 字。',
  ].join("\n");
}

function extractTextBlock(msg: {
  content: Array<{ type: string; text?: string }>;
}): string {
  const block = msg.content.find((b) => b.type === "text");
  return block && typeof block.text === "string" ? block.text : "";
}

function parseBatchResponse(
  raw: string
): Array<{ slotId: string; text: string }> {
  // 容错：去除代码块围栏
  const cleaned = raw
    .replace(/^```json\s*/gim, "")
    .replace(/^```\s*/gim, "")
    .replace(/```\s*$/gim, "")
    .trim();
  // 尝试提取首个 [ ... ] JSON 数组
  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");
  if (start < 0 || end <= start) {
    throw new Error(`无法在响应中找到 JSON 数组: ${cleaned.slice(0, 200)}`);
  }
  const jsonSlice = cleaned.slice(start, end + 1);
  const parsed = JSON.parse(jsonSlice) as Array<{ slotId: string; text: string }>;
  if (!Array.isArray(parsed)) throw new Error("响应解析不是数组");
  return parsed;
}

async function generateBatch(batch: Slot[]): Promise<TextMap> {
  let lastErr: unknown = null;
  for (let attempt = 1; attempt <= MAX_BATCH_RETRIES + 1; attempt++) {
    try {
      const msg = await anthropic.messages.create({
        model: MODEL,
        max_tokens: 4000,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: renderBatchUserPrompt(batch) }],
      });
      const raw = extractTextBlock(msg);
      const parsed = parseBatchResponse(raw);
      const map: TextMap = {};
      for (const item of parsed) {
        if (
          typeof item.slotId === "string" &&
          typeof item.text === "string" &&
          item.text.trim().length > 0
        ) {
          map[item.slotId] = item.text.trim();
        }
      }
      // 校验所有 slot 都有返回
      const missing = batch.map((s) => s.slotId).filter((id) => !(id in map));
      if (missing.length > 0) {
        throw new Error(`批次缺失 slot: ${missing.join(",")}`);
      }
      return map;
    } catch (err) {
      lastErr = err;
      console.warn(
        `[gen] 批次调用失败 (attempt ${attempt}/${MAX_BATCH_RETRIES + 1}):`,
        err instanceof Error ? err.message : err
      );
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

async function generateTexts(plan: Slot[], existing: TextMap): Promise<TextMap> {
  const texts: TextMap = { ...existing };
  const todo = plan.filter((s) => !(s.slotId in texts));
  if (todo.length === 0) {
    console.log("[gen] 所有 slot 已有文本，无需调用 API");
    return texts;
  }
  console.log(`[gen] 需生成 ${todo.length}/${plan.length} 条文本`);
  const batches = chunk(todo, BATCH_SIZE);
  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    console.log(
      `[gen] batch ${i + 1}/${batches.length} 开始生成 ${batch.length} 条...`
    );
    const batchMap = await generateBatch(batch);
    Object.assign(texts, batchMap);
    // 每批结束后落盘，保证中途失败不丢进度
    writeFileSync(TEXTS_PATH, JSON.stringify(texts, null, 2), "utf8");
    console.log(
      `[gen] batch ${i + 1}/${batches.length} 完成（累计 ${Object.keys(texts).length}/${TOTAL}）`
    );
  }
  return texts;
}

// ---------------------------------------------------------------------------
// Part C — 最终校验 & 统计
// ---------------------------------------------------------------------------

function validate(plan: Slot[], texts: TextMap) {
  // 文本数量
  const keys = Object.keys(texts);
  if (keys.length !== TOTAL) {
    throw new Error(`文本数量不符：期望 ${TOTAL}，实际 ${keys.length}`);
  }

  // 每条文本长度、去重
  const seen = new Set<string>();
  for (const id of keys) {
    const t = texts[id];
    if (!t || t.length < 5 || t.length > 200) {
      throw new Error(`slot ${id} 文本长度异常：${t?.length ?? 0}`);
    }
    if (seen.has(t)) {
      throw new Error(`重复文本：${id} -> ${t}`);
    }
    seen.add(t);
  }

  // 所有 slotId 都要有文本
  for (const s of plan) {
    if (!texts[s.slotId]) {
      throw new Error(`缺失文本：${s.slotId}`);
    }
  }

  // 统计摘要
  const byRating: Record<number, number> = {};
  const byCategory: Record<string, number> = {};
  const byCity: Record<string, number> = {};
  const byChannel: Record<string, number> = {};
  for (const s of plan) {
    byRating[s.rating] = (byRating[s.rating] ?? 0) + 1;
    byCategory[s.category] = (byCategory[s.category] ?? 0) + 1;
    byCity[s.city] = (byCity[s.city] ?? 0) + 1;
    byChannel[s.channel] = (byChannel[s.channel] ?? 0) + 1;
  }
  const mentions = (pat: RegExp) =>
    Object.values(texts).filter((t) => pat.test(t)).length;
  const edgeStats = {
    kids_or_elderly: mentions(/孩|老|娃/),
    construction: mentions(/施工/),
    emergency: mentions(/紧急|故障|SOS|卡住|停在/),
    bad_weather: mentions(/雨|雾/),
  };

  console.log("\n[gen] ===== 分布统计 =====");
  console.log("rating  :", byRating);
  console.log("category:", byCategory);
  console.log("city    :", byCity);
  console.log("channel :", byChannel);
  console.log("edge    :", edgeStats);
  console.log("===========================\n");
}

// ---------------------------------------------------------------------------
// 主入口
// ---------------------------------------------------------------------------

async function main() {
  mkdirSync(FIXTURES_DIR, { recursive: true });

  // 构建并落盘 distribution plan（始终重建，保证同 seed 下结果一致）
  const plan = buildDistributionPlan();
  writeFileSync(DISTRIBUTION_PATH, JSON.stringify(plan, null, 2), "utf8");
  console.log(`[gen] wrote distribution plan (${plan.length} slots)`);

  // 幂等性：若已有完整 texts，则跳过 API（D-07）
  const existing = loadExistingTexts();
  const coveredAll = plan.every((s) => existing[s.slotId]);
  if (coveredAll && Object.keys(existing).length === TOTAL) {
    console.log(
      "[gen] texts fixture already complete — skipping API calls (D-07)"
    );
    validate(plan, existing);
    return;
  }

  // 调用 API 生成缺失的文本
  if (!process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY === "sk-ant-...") {
    throw new Error(
      "ANTHROPIC_API_KEY 未在 .env.local 中配置有效值（仍为占位符 sk-ant-...）。\n" +
        "请在 https://console.anthropic.com/settings/keys 创建 key 并填入 .env.local 后重试。"
    );
  }
  const texts = await generateTexts(plan, existing);
  writeFileSync(TEXTS_PATH, JSON.stringify(texts, null, 2), "utf8");
  validate(plan, texts);
  console.log(`[gen] done: ${Object.keys(texts).length} texts`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
