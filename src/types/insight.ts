/**
 * Shared types for /api/insight/* routes + the /insight client components.
 * No runtime Prisma imports — safe for client bundle.
 */
import type { TopIssueItem } from "@/types/dashboard";

export interface PerIssueAnalysis {
  category: string;        // Category enum value (serialized as string)
  summary: string;         // 2-4 句专项摘要（D-05）
  quotes: string[];        // 2-3 句乘客原声（D-05）
}

export interface Recommendation {
  addressesCategory: string;  // Category enum value
  text: string;               // 一句可落地的产品动作（D-06）
}

export interface InsightGenerateResponse {
  snapshotId: string;
  generatedAt: string;        // ISO 8601
  modelVersion: string;
  topIssues: TopIssueItem[];
  overallSummary: string;     // 2-3 句整体摘要（D-04）
  perIssue: PerIssueAnalysis[];
  recommendations: Recommendation[];
}

export interface SnapshotListItem {
  id: string;
  generatedAt: string;
  modelVersion: string;
  issueCount: number;
}

// Loading a past snapshot returns the same shape as generating a new one
export type LoadedInsight = InsightGenerateResponse;
