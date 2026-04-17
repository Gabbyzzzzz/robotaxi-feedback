-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "FeedbackSource" AS ENUM ('app_rating', 'gov_complaint', 'social_media', 'customer_service');

-- CreateEnum
CREATE TYPE "TimeOfDay" AS ENUM ('morning_peak', 'daytime', 'evening_peak', 'night');

-- CreateEnum
CREATE TYPE "Weather" AS ENUM ('sunny', 'cloudy', 'rainy', 'foggy');

-- CreateEnum
CREATE TYPE "FeedbackStatus" AS ENUM ('pending', 'reviewing', 'resolved', 'ignored');

-- CreateEnum
CREATE TYPE "Category" AS ENUM ('pickup_experience', 'driving_comfort', 'route_planning', 'system_issue', 'cabin_environment', 'trust_safety', 'positive_general', 'other');

-- CreateEnum
CREATE TYPE "Sentiment" AS ENUM ('positive', 'neutral', 'negative');

-- CreateEnum
CREATE TYPE "Severity" AS ENUM ('low', 'medium', 'high', 'critical');

-- CreateTable
CREATE TABLE "feedback" (
    "id" TEXT NOT NULL,
    "passenger_id" TEXT NOT NULL,
    "trip_id" TEXT NOT NULL,
    "vehicle_id" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "route" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "feedback_text" TEXT NOT NULL,
    "feedback_source" "FeedbackSource" NOT NULL,
    "trip_date" TIMESTAMP(3) NOT NULL,
    "trip_duration" INTEGER NOT NULL,
    "trip_distance" DOUBLE PRECISION NOT NULL,
    "time_of_day" "TimeOfDay" NOT NULL,
    "weather" "Weather" NOT NULL,
    "is_first_ride" BOOLEAN NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "FeedbackStatus" NOT NULL DEFAULT 'pending',

    CONSTRAINT "feedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_enrichment" (
    "id" TEXT NOT NULL,
    "feedback_id" TEXT NOT NULL,
    "category" "Category" NOT NULL,
    "sentiment" "Sentiment" NOT NULL,
    "severity" "Severity" NOT NULL,
    "issue_tags" TEXT[],
    "confidence" DOUBLE PRECISION NOT NULL,
    "model_version" TEXT NOT NULL,
    "processed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_enrichment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insight_snapshot" (
    "id" TEXT NOT NULL,
    "generated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "filter_params" JSONB NOT NULL,
    "top_issues" JSONB NOT NULL,
    "summary" TEXT NOT NULL,
    "suggestions" TEXT NOT NULL,
    "model_version" TEXT NOT NULL,

    CONSTRAINT "insight_snapshot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "feedback_city_idx" ON "feedback"("city");

-- CreateIndex
CREATE INDEX "feedback_rating_idx" ON "feedback"("rating");

-- CreateIndex
CREATE INDEX "feedback_feedback_source_idx" ON "feedback"("feedback_source");

-- CreateIndex
CREATE INDEX "feedback_trip_date_idx" ON "feedback"("trip_date");

-- CreateIndex
CREATE INDEX "feedback_created_at_idx" ON "feedback"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "ai_enrichment_feedback_id_key" ON "ai_enrichment"("feedback_id");

-- CreateIndex
CREATE INDEX "ai_enrichment_category_idx" ON "ai_enrichment"("category");

-- CreateIndex
CREATE INDEX "ai_enrichment_severity_idx" ON "ai_enrichment"("severity");

-- CreateIndex
CREATE INDEX "ai_enrichment_sentiment_idx" ON "ai_enrichment"("sentiment");

-- CreateIndex
CREATE INDEX "insight_snapshot_generated_at_idx" ON "insight_snapshot"("generated_at");

-- AddForeignKey
ALTER TABLE "ai_enrichment" ADD CONSTRAINT "ai_enrichment_feedback_id_fkey" FOREIGN KEY ("feedback_id") REFERENCES "feedback"("id") ON DELETE CASCADE ON UPDATE CASCADE;
