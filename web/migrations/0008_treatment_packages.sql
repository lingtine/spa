-- Treatment courses ("liệu trình"): prepaid sessions of one service, used up by bookings
-- or deducted by hand, plus a "come back" reminder for customers with sessions left.
-- Booking/Setting only get ALTER TABLE ADD COLUMN: D1 cannot switch foreign keys off,
-- so redefining Booking would cascade-delete its reviews and payments.

CREATE TABLE "Package" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nameVi" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "sessions" INTEGER NOT NULL,
    "price" INTEGER NOT NULL,
    "validDays" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Package_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "Package_serviceId_idx" ON "Package"("serviceId");

CREATE TABLE "CustomerPackage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerId" TEXT NOT NULL,
    "packageId" TEXT,
    "serviceId" TEXT NOT NULL,
    "nameVi" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "totalSessions" INTEGER NOT NULL,
    "price" INTEGER NOT NULL,
    "expiresOn" TEXT,
    "cancelledAt" DATETIME,
    "note" TEXT,
    "remindedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CustomerPackage_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CustomerPackage_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "Package" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "CustomerPackage_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "CustomerPackage_customerId_idx" ON "CustomerPackage"("customerId");
CREATE INDEX "CustomerPackage_serviceId_idx" ON "CustomerPackage"("serviceId");

CREATE TABLE "PackageSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerPackageId" TEXT NOT NULL,
    "bookingId" TEXT,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PackageSession_customerPackageId_fkey" FOREIGN KEY ("customerPackageId") REFERENCES "CustomerPackage" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PackageSession_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "PackageSession_bookingId_key" ON "PackageSession"("bookingId");
CREATE INDEX "PackageSession_customerPackageId_idx" ON "PackageSession"("customerPackageId");

ALTER TABLE "Booking" ADD COLUMN "customerPackageId" TEXT REFERENCES "CustomerPackage" ("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Setting" ADD COLUMN "packageRemindDays" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Setting" ADD COLUMN "packageNoShowUsesSession" BOOLEAN NOT NULL DEFAULT false;

-- Notification: bookingId becomes optional and customerId is added, for messages about a
-- customer rather than one booking. No table references Notification, so rebuilding it
-- cascades nothing.
CREATE TABLE "new_Notification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "bookingId" TEXT,
    "customerId" TEXT,
    "channel" TEXT NOT NULL DEFAULT 'ZNS',
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "templateId" TEXT,
    "payload" TEXT NOT NULL,
    "response" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Notification_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Notification_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Notification" ("bookingId", "channel", "createdAt", "id", "payload", "response", "status", "templateId", "type") SELECT "bookingId", "channel", "createdAt", "id", "payload", "response", "status", "templateId", "type" FROM "Notification";
DROP TABLE "Notification";
ALTER TABLE "new_Notification" RENAME TO "Notification";
CREATE INDEX "Notification_bookingId_idx" ON "Notification"("bookingId");
CREATE INDEX "Notification_customerId_idx" ON "Notification"("customerId");
CREATE INDEX "Notification_status_createdAt_idx" ON "Notification"("status", "createdAt");
