import type { Prisma } from "@prisma/client";
import { prisma } from "../prisma";
import { getSettings } from "../settings";
import { nowInSpa } from "../time";
import { weekdayOf, type EngineInput } from "./engine";

export const ACTIVE_STATUSES = ["PENDING", "CONFIRMED"];

/** Bookings that hold capacity: PENDING/CONFIRMED, minus PENDING holds that have expired. */
export function activeBookingWhere(now = new Date()): Prisma.BookingWhereInput {
  return { status: { in: ACTIVE_STATUSES }, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] };
}

export type LoadOptions = { staffId?: string | null; excludeBookingId?: string; ignoreLead?: boolean; now?: Date };

/** Everything the engine needs for one date + service. Null when the service is missing or inactive. */
export async function loadDay(date: string, serviceId: string, opts: LoadOptions = {}) {
  const now = opts.now ?? new Date();
  const [settings, service, dayOff, hours, bookings] = await Promise.all([
    getSettings(),
    prisma.service.findUnique({ where: { id: serviceId } }),
    prisma.dayOff.findUnique({ where: { date } }),
    prisma.businessHours.findUnique({ where: { weekday: weekdayOf(date) } }),
    prisma.booking.findMany({ where: { date, ...activeBookingWhere(now) }, select: { id: true, startTime: true, endTime: true } }),
  ]);
  if (!service || !service.active) return null;
  const { date: today, minutes: nowMin } = nowInSpa(now);
  const input: EngineInput = {
    date,
    today,
    nowMin,
    service: { id: service.id, durationMin: service.durationMin },
    // No row yet (fresh DB without migration backfill): fall back to the legacy single pair.
    hours: hours ?? { closed: false, openTime: settings.openTime, closeTime: settings.closeTime },
    dayOff,
    bookings,
    staff: [],
    resource: null,
    settings,
    staffId: opts.staffId,
    excludeBookingId: opts.excludeBookingId,
    ignoreLead: opts.ignoreLead,
  };
  return { input, settings, service, dayOff };
}
