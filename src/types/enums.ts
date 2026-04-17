// 从 Prisma 生成的 client 重新导出枚举类型，供 API / 组件统一导入。
// 对应 docs/DATA-SCHEMA.md §3 和 prisma/schema.prisma 中的 enum 定义。
export {
  FeedbackSource,
  TimeOfDay,
  Weather,
  FeedbackStatus,
  Category,
  Sentiment,
  Severity,
} from "@prisma/client";

// 便利类型：所有枚举的字面量联合类型
import type {
  FeedbackSource as FS,
  TimeOfDay as TOD,
  Weather as W,
  FeedbackStatus as FST,
  Category as C,
  Sentiment as S,
  Severity as SV,
} from "@prisma/client";

export type FeedbackSourceValue = `${FS}`;
export type TimeOfDayValue = `${TOD}`;
export type WeatherValue = `${W}`;
export type FeedbackStatusValue = `${FST}`;
export type CategoryValue = `${C}`;
export type SentimentValue = `${S}`;
export type SeverityValue = `${SV}`;
