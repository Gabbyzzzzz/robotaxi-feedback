/**
 * Impact Score = frequency × category_weight × negative_ratio (AIEN-03)
 * category_weight 来自 CATEGORY_GROUP_WEIGHTS (safety=3, functional=2, experience=1)
 * 纯函数，无 IO，便于单测。
 */
import type { Category } from "@prisma/client";
import {
  CATEGORY_GROUP,
  CATEGORY_GROUP_WEIGHTS,
  type CategoryGroup,
} from "@/lib/constants";

export function categoryToGroup(category: Category): CategoryGroup {
  return CATEGORY_GROUP[category];
}

export function categoryWeight(category: Category): number {
  return CATEGORY_GROUP_WEIGHTS[CATEGORY_GROUP[category]];
}

export interface ImpactScoreInput {
  frequency: number;
  category: Category;
  negativeRatio: number; // 0..1
}

export function computeImpactScore(input: ImpactScoreInput): number {
  const { frequency, category, negativeRatio } = input;
  return frequency * categoryWeight(category) * negativeRatio;
}
