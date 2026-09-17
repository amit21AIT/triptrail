CREATE TABLE "AIDailyUsage" (
    "id" TEXT NOT NULL,
    "scopeKey" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AIDailyUsage_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AIDailyUsage_scopeKey_day_key" ON "AIDailyUsage"("scopeKey", "day");
CREATE INDEX "AIDailyUsage_day_idx" ON "AIDailyUsage"("day");
