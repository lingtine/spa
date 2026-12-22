-- Add-on services: extra services booked on top of a main one, done by the same therapist.
-- Additive only (ALTER TABLE ADD COLUMN / CREATE TABLE): D1 cannot switch foreign keys off,
-- so redefining Booking would cascade-delete its reviews and payments.
ALTER TABLE "Service" ADD COLUMN "isAddon" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Booking" ADD COLUMN "addonMin" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Booking" ADD COLUMN "addonPrice" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE "ServiceAddon" (
    "serviceId" TEXT NOT NULL,
    "addonId" TEXT NOT NULL,

    PRIMARY KEY ("serviceId", "addonId"),
    CONSTRAINT "ServiceAddon_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ServiceAddon_addonId_fkey" FOREIGN KEY ("addonId") REFERENCES "Service" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "ServiceAddon_addonId_idx" ON "ServiceAddon"("addonId");

CREATE TABLE "BookingAddon" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "bookingId" TEXT NOT NULL,
    "serviceId" TEXT,
    "nameVi" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "durationMin" INTEGER NOT NULL,
    CONSTRAINT "BookingAddon_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BookingAddon_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "BookingAddon_bookingId_idx" ON "BookingAddon"("bookingId");
