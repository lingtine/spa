-- Phase 2: therapists, shifts, time off, room/bed types.
-- New Booking/Service columns use ALTER TABLE so existing rows are kept as they are.

-- CreateTable
CREATE TABLE "Staff" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "avatarUrl" TEXT,
    "bio" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "StaffService" (
    "staffId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,

    PRIMARY KEY ("staffId", "serviceId"),
    CONSTRAINT "StaffService_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StaffService_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StaffShift" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "staffId" TEXT NOT NULL,
    "weekday" INTEGER NOT NULL,
    "start" TEXT NOT NULL,
    "end" TEXT NOT NULL,
    CONSTRAINT "StaffShift_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StaffTimeOff" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "staffId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "start" TEXT,
    "end" TEXT,
    "reason" TEXT,
    CONSTRAINT "StaffTimeOff_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ResourceType" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

ALTER TABLE "Service" ADD COLUMN "resourceTypeId" TEXT REFERENCES "ResourceType" ("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Booking" ADD COLUMN "staffId" TEXT REFERENCES "Staff" ("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Booking" ADD COLUMN "resourceTypeId" TEXT REFERENCES "ResourceType" ("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "Booking_staffId_date_idx" ON "Booking"("staffId", "date");
CREATE INDEX "StaffService_serviceId_idx" ON "StaffService"("serviceId");
CREATE INDEX "StaffShift_staffId_weekday_idx" ON "StaffShift"("staffId", "weekday");
CREATE INDEX "StaffTimeOff_staffId_date_idx" ON "StaffTimeOff"("staffId", "date");

-- Keep today's behaviour: one bed type sized like the old spa-wide capacity, used by every
-- service and every existing booking. With no staff yet, slots come out exactly as before.
INSERT INTO "ResourceType" ("id", "name", "quantity", "createdAt", "updatedAt")
SELECT 'rt_default', 'Giường', "capacity", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP FROM "Setting" WHERE "id" = 1;
UPDATE "Service" SET "resourceTypeId" = 'rt_default' WHERE EXISTS (SELECT 1 FROM "ResourceType" WHERE "id" = 'rt_default');
UPDATE "Booking" SET "resourceTypeId" = (SELECT "resourceTypeId" FROM "Service" WHERE "Service"."id" = "Booking"."serviceId");
