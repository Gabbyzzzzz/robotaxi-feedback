/**
 * 英文 enum → 中文 label 映射
 *
 * 所有 UI 组件通过 getLabel(MAP, value) 获取中文显示文本，
 * 禁止在组件内硬编码中文（见 CLAUDE.md 代码规范）。
 *
 * 枚举取值来源：docs/DATA-SCHEMA.md §2.2 §3
 * 中文命名来源：docs/BUSINESS-UNDERSTANDING.md 第 2 节「六类问题域」
 */

import type {
  Category,
  Sentiment,
  Severity,
  FeedbackSource,
  TimeOfDay,
  Weather,
  FeedbackStatus,
} from "@prisma/client";

// ============================================================
// AI 分类 (Category) — DATA-SCHEMA.md §2.2
// ============================================================

export const CATEGORY_LABELS: Record<Category, string> = {
  pickup_experience: "接驾体验",
  driving_comfort: "驾驶平稳度",
  route_planning: "路线规划",
  system_issue: "系统故障",
  cabin_environment: "车内环境",
  trust_safety: "信任与安全感",
  positive_general: "正面反馈",
  other: "其他",
};

export const CATEGORY_ORDER: Category[] = [
  "driving_comfort",
  "pickup_experience",
  "route_planning",
  "trust_safety",
  "system_issue",
  "cabin_environment",
  "positive_general",
  "other",
];

// ============================================================
// 情绪 (Sentiment)
// ============================================================

export const SENTIMENT_LABELS: Record<Sentiment, string> = {
  positive: "正面",
  neutral: "中性",
  negative: "负面",
};

export const SENTIMENT_ORDER: Sentiment[] = ["negative", "neutral", "positive"];

// Sentiment badge colors — D-15: green (positive) / gray (neutral) / red (negative)
export const SENTIMENT_BADGE_CLASS: Record<Sentiment, string> = {
  positive: "bg-green-100 text-green-700 border-green-200",
  neutral:  "bg-gray-100 text-gray-700 border-gray-200",
  negative: "bg-red-100 text-red-700 border-red-200",
};

// ============================================================
// 严重度 (Severity) + Impact Score 权重
// ============================================================

export const SEVERITY_LABELS: Record<Severity, string> = {
  low: "低",
  medium: "中",
  high: "高",
  critical: "严重",
};

export const SEVERITY_ORDER: Severity[] = ["critical", "high", "medium", "low"];

// Severity badge colors — D-14: red (critical) / orange (high) / yellow (medium) / gray (low)
export const SEVERITY_BADGE_CLASS: Record<Severity, string> = {
  low:      "bg-gray-100 text-gray-700 border-gray-200",
  medium:   "bg-yellow-100 text-yellow-700 border-yellow-200",
  high:     "bg-orange-100 text-orange-700 border-orange-200",
  critical: "bg-red-100 text-red-700 border-red-200",
};

/**
 * Impact Score severity 权重 (docs/BUSINESS-UNDERSTANDING.md §5.3)
 * safety = 3 (critical, high — 安全类问题)
 * functional = 2 (medium — 功能类问题)
 * experience = 1 (low — 体验偏好)
 */
export const SEVERITY_WEIGHTS: Record<Severity, number> = {
  critical: 3,
  high: 3,
  medium: 2,
  low: 1,
};

// ============================================================
// 反馈渠道 (FeedbackSource)
// ============================================================

export const FEEDBACK_SOURCE_LABELS: Record<FeedbackSource, string> = {
  app_rating: "App 评价",
  customer_service: "客服工单",
  social_media: "社交媒体",
  gov_complaint: "市政投诉",
};

export const FEEDBACK_SOURCE_ORDER: FeedbackSource[] = [
  "app_rating",
  "customer_service",
  "social_media",
  "gov_complaint",
];

// ============================================================
// 时段 (TimeOfDay)
// ============================================================

export const TIME_OF_DAY_LABELS: Record<TimeOfDay, string> = {
  morning_peak: "早高峰",
  daytime: "白天",
  evening_peak: "晚高峰",
  night: "夜间",
};

export const TIME_OF_DAY_ORDER: TimeOfDay[] = [
  "morning_peak",
  "daytime",
  "evening_peak",
  "night",
];

// ============================================================
// 天气 (Weather)
// ============================================================

export const WEATHER_LABELS: Record<Weather, string> = {
  sunny: "晴",
  cloudy: "多云",
  rainy: "雨",
  foggy: "雾",
};

export const WEATHER_ORDER: Weather[] = ["sunny", "cloudy", "rainy", "foggy"];

// ============================================================
// 处理状态 (FeedbackStatus)
// ============================================================

export const FEEDBACK_STATUS_LABELS: Record<FeedbackStatus, string> = {
  pending: "待处理",
  reviewing: "处理中",
  resolved: "已解决",
  ignored: "已忽略",
};

export const FEEDBACK_STATUS_ORDER: FeedbackStatus[] = [
  "pending",
  "reviewing",
  "resolved",
  "ignored",
];

// ============================================================
// 城市 (City) — 已经是中文，通过这里统一暴露便于筛选 UI 使用
// ============================================================

export type CityValue = "广州" | "上海" | "北京" | "武汉";

export const CITY_LABELS: Record<CityValue, string> = {
  广州: "广州",
  上海: "上海",
  北京: "北京",
  武汉: "武汉",
};

export const CITY_ORDER: CityValue[] = ["广州", "上海", "北京", "武汉"];

// ============================================================
// 评分 (Rating)
// ============================================================

export type RatingValue = 1 | 2 | 3 | 4 | 5;

export const RATING_LABELS: Record<RatingValue, string> = {
  1: "1 星",
  2: "2 星",
  3: "3 星",
  4: "4 星",
  5: "5 星",
};

export const RATING_ORDER: RatingValue[] = [5, 4, 3, 2, 1];

// ============================================================
// 辅助函数
// ============================================================

/**
 * 从 label 映射表中安全取值。未命中时返回原值（而不是 undefined 或抛错），
 * 这样即使 DB 引入了新枚举值，UI 仍然可以显示字面量而不崩溃。
 */
export function getLabel<K extends string | number>(
  map: Record<string, string>,
  value: K,
): string {
  const key = String(value);
  return map[key] ?? key;
}

// ============================================================
// 完整枚举值列表（供测试与筛选 UI 使用）
// ============================================================

// ============================================================
// Category → Impact Score 组别映射 (AIEN-03)
// 业务分组来源: docs/BUSINESS-UNDERSTANDING.md §5.3
// safety=3 (系统/安全), functional=2 (核心功能), experience=1 (体验)
// ============================================================

export type CategoryGroup = "safety" | "functional" | "experience";

export const CATEGORY_GROUP: Record<Category, CategoryGroup> = {
  system_issue:      "safety",
  trust_safety:      "safety",
  driving_comfort:   "functional",
  pickup_experience: "functional",
  route_planning:    "functional",
  cabin_environment: "experience",
  positive_general:  "experience",
  other:             "experience",
};

export const CATEGORY_GROUP_WEIGHTS: Record<CategoryGroup, number> = {
  safety: 3,
  functional: 2,
  experience: 1,
};

export const ALL_CATEGORY_VALUES = Object.keys(CATEGORY_LABELS) as Category[];
export const ALL_SENTIMENT_VALUES = Object.keys(SENTIMENT_LABELS) as Sentiment[];
export const ALL_SEVERITY_VALUES = Object.keys(SEVERITY_LABELS) as Severity[];
export const ALL_FEEDBACK_SOURCE_VALUES = Object.keys(
  FEEDBACK_SOURCE_LABELS,
) as FeedbackSource[];
export const ALL_TIME_OF_DAY_VALUES = Object.keys(
  TIME_OF_DAY_LABELS,
) as TimeOfDay[];
export const ALL_WEATHER_VALUES = Object.keys(WEATHER_LABELS) as Weather[];
export const ALL_FEEDBACK_STATUS_VALUES = Object.keys(
  FEEDBACK_STATUS_LABELS,
) as FeedbackStatus[];
