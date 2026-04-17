// Anthropic SDK 封装。Phase 1 只暴露 client；Phase 4 会加入 classify/generateInsight。
import Anthropic from "@anthropic-ai/sdk";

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
