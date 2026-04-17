/**
 * Feedback list API contract — shared between src/app/api/feedback/route.ts
 * and the UI at src/app/feedback/.
 * Keep this module free of runtime Prisma imports (types only) so the UI
 * can bundle it without pulling in @prisma/client on the client.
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

export interface FeedbackEnrichment {
  category: Category;
  sentiment: Sentiment;
  severity: Severity;
  issueTags: string[];
  confidence: number;
  modelVersion: string;
  processedAt: string; // ISO
}

export interface FeedbackListItem {
  id: string;
  passengerId: string;
  tripId: string;
  vehicleId: string;
  city: string;
  route: string;
  rating: number; // 1..5
  feedbackText: string;
  feedbackSource: FeedbackSource;
  tripDate: string;       // ISO
  tripDuration: number;   // minutes
  tripDistance: number;   // km
  timeOfDay: TimeOfDay;
  weather: Weather;
  isFirstRide: boolean;
  createdAt: string;      // ISO
  status: FeedbackStatus;
  enrichment: FeedbackEnrichment | null;
}

export interface FeedbackListResponse {
  items: FeedbackListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export type FeedbackSortKey =
  | "tripDate_desc"
  | "tripDate_asc"
  | "rating_desc"
  | "rating_asc";

export const FEEDBACK_SORT_VALUES: readonly FeedbackSortKey[] = [
  "tripDate_desc",
  "tripDate_asc",
  "rating_desc",
  "rating_asc",
] as const;

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export interface FeedbackListQuery {
  page: number;
  pageSize: number;
  rating?: number[];             // subset of [1,2,3,4,5]
  city?: string[];               // subset of CITY_ORDER
  route?: string;                // contains match
  channel?: FeedbackSource[];
  category?: Category[];
  severity?: Severity[];
  dateFrom?: string;             // ISO date
  dateTo?: string;               // ISO date
  sort: FeedbackSortKey;
}
