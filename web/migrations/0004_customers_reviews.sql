-- Phase 3: customer profiles and post-visit reviews.

-- CreateTable
CREATE TABLE "Customer" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "phone" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "zaloUserId" TEXT,
    "note" TEXT,
    "visitCount" INTEGER NOT NULL DEFAULT 0,
    "noShowCount" INTEGER NOT NULL DEFAULT 0,
    "totalSpent" INTEGER NOT NULL DEFAULT 0,
    "blocked" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Review" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "bookingId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Review_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

ALTER TABLE "Booking" ADD COLUMN "customerId" TEXT REFERENCES "Customer" ("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Setting" ADD COLUMN "noShowBlockThreshold" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX "Booking_customerId_idx" ON "Booking"("customerId");
CREATE UNIQUE INDEX "Customer_phone_key" ON "Customer"("phone");
CREATE UNIQUE INDEX "Review_bookingId_key" ON "Review"("bookingId");
CREATE INDEX "Review_createdAt_idx" ON "Review"("createdAt");

-- Build one customer per phone from existing bookings: latest name/email, visit and
-- no-show counts, and spend from completed bookings.
INSERT INTO "Customer" ("id", "phone", "name", "email", "zaloUserId", "visitCount", "noShowCount", "totalSpent", "createdAt", "updatedAt")
SELECT
  'cus_' || b."phone",
  b."phone",
  (SELECT x."customerName" FROM "Booking" x WHERE x."phone" = b."phone" ORDER BY x."createdAt" DESC LIMIT 1),
  (SELECT x."email" FROM "Booking" x WHERE x."phone" = b."phone" AND x."email" IS NOT NULL ORDER BY x."createdAt" DESC LIMIT 1),
  (SELECT x."zaloUserId" FROM "Booking" x WHERE x."phone" = b."phone" AND x."zaloUserId" IS NOT NULL ORDER BY x."createdAt" DESC LIMIT 1),
  SUM(CASE WHEN b."status" = 'COMPLETED' THEN 1 ELSE 0 END),
  SUM(CASE WHEN b."status" = 'NO_SHOW' THEN 1 ELSE 0 END),
  COALESCE(SUM(CASE WHEN b."status" = 'COMPLETED' THEN (SELECT s."price" FROM "Service" s WHERE s."id" = b."serviceId") ELSE 0 END), 0),
  MIN(b."createdAt"),
  CURRENT_TIMESTAMP
FROM "Booking" b
GROUP BY b."phone";
UPDATE "Booking" SET "customerId" = 'cus_' || "phone";
