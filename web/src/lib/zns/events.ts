import type { Booking, Service } from "@prisma/client";
import { prisma } from "../prisma";
import { getSettings } from "../settings";
import { sendZns } from "./client";
import { buildTemplateData, templateIdFor, toZaloPhone, type ZnsType } from "./templates";
import { nowInSpa, spaDateTime } from "../time";
import { reviewUrl } from "../review";

type FullBooking = Booking & { service: Service };

async function notify(booking: FullBooking, type: ZnsType) {
  const settings = await getSettings();
  return sendZns({
    bookingId: booking.id,
    type,
    phone: toZaloPhone(booking.phone),
    templateId: templateIdFor(type),
    templateData: buildTemplateData(booking, settings, await extraData(booking, type)),
  });
}

/** Parameters only some templates have. */
async function extraData(booking: FullBooking, type: ZnsType): Promise<Record<string, string>> {
  if (type === "REVIEW") return { review_url: (await reviewUrl(booking.code, booking.locale)) ?? "" };
  return {};
}

export const onBookingCreated = (b: FullBooking) => notify(b, "CREATED");
export const onBookingConfirmed = (b: FullBooking) => notify(b, "CONFIRM");
export const onBookingRescheduled = (b: FullBooking) => notify(b, "RESCHEDULE");
export const onBookingCompleted = (b: FullBooking) => notify(b, "REVIEW");
export const onBookingCancelled = (b: FullBooking) => notify(b, "CANCEL");

/** Resend a notification of the same type for a booking (admin action). */
export async function resendNotification(notificationId: string) {
  const n = await prisma.notification.findUnique({ where: { id: notificationId }, include: { booking: { include: { service: true } } } });
  if (!n) return null;
  if (n.booking) return notify(n.booking, n.type as ZnsType);
  // Not about a booking (course reminder): send the stored message again as it was.
  const stored = JSON.parse(n.payload) as { phone: string; template_data: Record<string, string>; tracking_id?: string };
  return sendZns({ customerId: n.customerId, trackingId: stored.tracking_id, type: n.type as ZnsType, phone: stored.phone, templateId: templateIdFor(n.type as ZnsType), templateData: stored.template_data });
}

/**
 * Reminder window: CONFIRMED bookings starting within reminderHoursBefore from now,
 * not yet reminded, not already started.
 */
export async function sendReminders(now = new Date()) {
  const settings = await getSettings();
  const horizon = now.getTime() + settings.reminderHoursBefore * 3_600_000;
  const fromDate = nowInSpa(now).date;
  const toDate = nowInSpa(new Date(horizon)).date;
  const candidates = await prisma.booking.findMany({
    where: { status: "CONFIRMED", reminderSentAt: null, date: { gte: fromDate, lte: toDate } },
    include: { service: true },
  });
  let sent = 0;
  for (const b of candidates) {
    const startsAt = spaDateTime(b.date, b.startTime).getTime();
    if (startsAt < now.getTime() || startsAt > horizon) continue;
    await prisma.booking.update({ where: { id: b.id }, data: { reminderSentAt: now } });
    await notify(b, "REMIND");
    sent++;
  }
  return { checked: candidates.length, sent };
}
