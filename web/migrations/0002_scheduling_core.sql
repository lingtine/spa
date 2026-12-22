-- Phase 1: weekly hours, buffer, booking horizon, PENDING expiry, reschedule, shared rate limit.
-- Columns are added with ALTER TABLE (not table rebuilds) so existing rows and their
-- Notification children are untouched.

ALTER TABLE "Booking" ADD COLUMN "expiresAt" DATETIME;
ALTER TABLE "Booking" ADD COLUMN "cancelReason" TEXT;
ALTER TABLE "Booking" ADD COLUMN "rescheduleCount" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "Setting" ADD COLUMN "bufferMin" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Setting" ADD COLUMN "maxAdvanceDays" INTEGER NOT NULL DEFAULT 60;
ALTER TABLE "Setting" ADD COLUMN "autoConfirm" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Setting" ADD COLUMN "pendingExpireMin" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "BusinessHours" (
    "weekday" INTEGER NOT NULL PRIMARY KEY,
    "closed" BOOLEAN NOT NULL DEFAULT false,
    "openTime" TEXT NOT NULL DEFAULT '09:00',
    "closeTime" TEXT NOT NULL DEFAULT '21:00',
    "breakStart" TEXT,
    "breakEnd" TEXT
);

-- CreateTable
CREATE TABLE "RateLimit" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "windowStart" BIGINT NOT NULL,
    "count" INTEGER NOT NULL
);

-- Keep today's schedule: every weekday gets the current single open/close pair.
INSERT OR IGNORE INTO "Setting" ("id") VALUES (1);
INSERT INTO "BusinessHours" ("weekday", "closed", "openTime", "closeTime") SELECT 0, false, "openTime", "closeTime" FROM "Setting" WHERE "id" = 1;
INSERT INTO "BusinessHours" ("weekday", "closed", "openTime", "closeTime") SELECT 1, false, "openTime", "closeTime" FROM "Setting" WHERE "id" = 1;
INSERT INTO "BusinessHours" ("weekday", "closed", "openTime", "closeTime") SELECT 2, false, "openTime", "closeTime" FROM "Setting" WHERE "id" = 1;
INSERT INTO "BusinessHours" ("weekday", "closed", "openTime", "closeTime") SELECT 3, false, "openTime", "closeTime" FROM "Setting" WHERE "id" = 1;
INSERT INTO "BusinessHours" ("weekday", "closed", "openTime", "closeTime") SELECT 4, false, "openTime", "closeTime" FROM "Setting" WHERE "id" = 1;
INSERT INTO "BusinessHours" ("weekday", "closed", "openTime", "closeTime") SELECT 5, false, "openTime", "closeTime" FROM "Setting" WHERE "id" = 1;
INSERT INTO "BusinessHours" ("weekday", "closed", "openTime", "closeTime") SELECT 6, false, "openTime", "closeTime" FROM "Setting" WHERE "id" = 1;
