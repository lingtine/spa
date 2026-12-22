import type { Booking, Service } from "@prisma/client";
import { prisma } from "../prisma";
import { BookingError, bookingInclude, changeStatus, stillFits } from "../booking";
import { paymentProvider } from "./provider";
import type { CallbackResult } from "./types";

/**
 * Start (or restart) the deposit payment for a PENDING booking whose deposit is unpaid.
 * Each call is a new attempt with its own txnRef.
 */
export async function startPayment(booking: Booking & { service: Service }, ctx: { origin: string; ip: string }) {
  if (booking.status !== "PENDING" || booking.paymentStatus !== "PENDING" || booking.depositAmount <= 0) throw new BookingError("INVALID_STATE");
  if (booking.expiresAt && booking.expiresAt <= new Date()) throw new BookingError("TOO_LATE");
  const provider = paymentProvider();
  const txnRef = `${booking.code.replace(/[^A-Z0-9]/gi, "")}${Date.now().toString(36).toUpperCase()}`;
  await prisma.payment.create({ data: { bookingId: booking.id, provider: provider.name, amount: booking.depositAmount, txnRef } });
  const payUrl = await provider.createPaymentUrl({
    txnRef,
    amount: booking.depositAmount,
    orderInfo: `Dat coc ${booking.code}`,
    returnUrl: `${ctx.origin.replace(/\/$/, "")}/api/payments/vnpay/return`,
    ipAddr: ctx.ip,
    locale: booking.locale === "en" ? "en" : "vi",
    expiresAt: booking.expiresAt,
  });
  return { payUrl, txnRef };
}

export type ApplyOutcome =
  | { code: "00"; bookingCode: string; locale: string; paid: boolean }
  | { code: "01" | "02" | "04" | "97"; bookingCode?: string; locale?: string; paid?: boolean };

/**
 * Apply a verified gateway callback once. Safe to call from both the IPN and the
 * browser return (whichever arrives first wins; the other sees "02").
 * Codes follow VNPay's IPN contract: 00 ok, 01 order not found, 02 already handled, 04 wrong amount, 97 bad signature.
 */
export async function applyPayment(result: CallbackResult): Promise<ApplyOutcome> {
  if (!result.valid) return { code: "97" };
  const payment = await prisma.payment.findUnique({ where: { txnRef: result.txnRef }, include: { booking: true } });
  if (!payment) return { code: "01" };
  const ref = { bookingCode: payment.booking.code, locale: payment.booking.locale };
  if (payment.amount !== result.amount) return { code: "04", ...ref };
  if (payment.status !== "PENDING") return { code: "02", ...ref, paid: payment.status === "PAID" };

  const nextStatus = result.success ? "PAID" : "FAILED";
  const claimed = await prisma.payment.updateMany({
    where: { id: payment.id, status: "PENDING" },
    data: { status: nextStatus, providerRef: result.providerRef, raw: JSON.stringify(result.raw) },
  });
  if (claimed.count === 0) return { code: "02", ...ref };
  if (!result.success) return { code: "00", ...ref, paid: false };

  const booking = await prisma.booking.findUnique({ where: { id: payment.bookingId }, include: bookingInclude });
  if (!booking) return { code: "00", ...ref, paid: true };

  if (booking.status === "PENDING") {
    // Paid after the hold lapsed: keep it only if the slot is still free.
    const lapsed = !!booking.expiresAt && booking.expiresAt <= new Date();
    if (lapsed && !(await stillFits(booking))) {
      await prisma.booking.update({ where: { id: booking.id }, data: { paymentStatus: "PAID" } });
      await changeStatus(booking.id, "CANCELLED", { cancelReason: "PAID_AFTER_EXPIRY" });
    } else {
      await prisma.booking.update({ where: { id: booking.id }, data: { paymentStatus: "PAID" } });
      await changeStatus(booking.id, "CONFIRMED").catch((e) => { if (!(e instanceof BookingError)) throw e; });
    }
  } else if (booking.status === "CONFIRMED") {
    await prisma.booking.update({ where: { id: booking.id }, data: { paymentStatus: "PAID" } });
  } else {
    // Already cancelled/expired: money arrived for nothing, refund it.
    await prisma.booking.update({ where: { id: booking.id }, data: { paymentStatus: "REFUND_PENDING" } });
  }
  return { code: "00", ...ref, paid: true };
}
