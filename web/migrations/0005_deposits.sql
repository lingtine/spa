-- Phase 4: online deposits (VNPay). Off by default: depositMode = 'NONE'.

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "bookingId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "txnRef" TEXT NOT NULL,
    "providerRef" TEXT,
    "raw" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Payment_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

ALTER TABLE "Booking" ADD COLUMN "depositAmount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Booking" ADD COLUMN "paymentStatus" TEXT NOT NULL DEFAULT 'NONE';

ALTER TABLE "Setting" ADD COLUMN "depositMode" TEXT NOT NULL DEFAULT 'NONE';
ALTER TABLE "Setting" ADD COLUMN "depositType" TEXT NOT NULL DEFAULT 'PERCENT';
ALTER TABLE "Setting" ADD COLUMN "depositValue" INTEGER NOT NULL DEFAULT 30;
ALTER TABLE "Setting" ADD COLUMN "depositExpireMin" INTEGER NOT NULL DEFAULT 15;

CREATE UNIQUE INDEX "Payment_txnRef_key" ON "Payment"("txnRef");
CREATE INDEX "Payment_bookingId_idx" ON "Payment"("bookingId");
