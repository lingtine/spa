import type { Prisma } from "@prisma/client";
import { prisma } from "../prisma";
import { getSettings } from "../settings";
import { nowInSpa } from "../time";
import { weekdayOf, type EngineInput, type EngineStaff } from "./engine";

export const ACTIVE_STATUSES = ["PENDING", "CONFIRMED"];

/** Bookings that hold capacity: PENDING/CONFIRMED, minus PENDING holds that have expired. */
export function activeBookingWhere(now = new Date()): Prisma.BookingWhereInput {
  return { status: { in: ACTIVE_STATUSES }, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] };
}

export type LoadOptions = {
  staffId?: string | null; excludeBookingId?: string; ignoreLead?: boolean; now?: Date;
  /** Add-on minutes booked on top of the service: the slot gets this much longer. */
  extraMin?: number;
};

/** Everything the engine needs for one date + service. Null when the service is missing or inactive. */
export async function loadDay(date: string, serviceId: string, opts: LoadOptions = {}) {
  const now = opts.now ?? new Date();
  const weekday = weekdayOf(date);
  const [settings, service, dayOff, hours, bookings, staffRows] = await Promise.all([
    getSettings(),
    prisma.service.findUnique({ where: { id: serviceId }, include: { resourceType: true } }),
    prisma.dayOff.findUnique({ where: { date } }),
    prisma.businessHours.findUnique({ where: { weekday } }),
    prisma.booking.findMany({ where: { date, ...activeBookingWhere(now) }, select: { id: true, startTime: true, endTime: true, staffId: true, resourceTypeId: true } }),
    prisma.staff.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        services: { select: { serviceId: true } },
        shifts: { where: { weekday }, select: { start: true, end: true } },
        timeOff: { where: { date }, select: { start: true, end: true } },
      },
    }),
  ]);
  if (!service || !service.active) return null;
  const staff: EngineStaff[] = staffRows.map((s) => ({ id: s.id, serviceIds: s.services.map((x) => x.serviceId), shifts: s.shifts, timeOff: s.timeOff }));
  const { date: today, minutes: nowMin } = nowInSpa(now);
  const input: EngineInput = {
    date,
    today,
    nowMin,
    service: { id: service.id, durationMin: service.durationMin + (opts.extraMin ?? 0), resourceTypeId: service.resourceTypeId },
    // No row yet (fresh DB without migration backfill): fall back to the legacy single pair.
    hours: hours ?? { closed: false, openTime: settings.openTime, closeTime: settings.closeTime },
    dayOff,
    bookings,
    staff,
    resource: service.resourceType ? { id: service.resourceType.id, quantity: service.resourceType.quantity } : null,
    settings,
    staffId: opts.staffId,
    excludeBookingId: opts.excludeBookingId,
    ignoreLead: opts.ignoreLead,
  };
  return { input, settings, service, dayOff };
}
