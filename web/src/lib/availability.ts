import { prisma } from "./prisma";
import { getSettings } from "./settings";
import { nowInSpa, toHHMM, toMin } from "./time";

export const ACTIVE_STATUSES = ["PENDING", "CONFIRMED"];

export type Slot = { start: string; end: string; available: boolean; remaining: number };

/**
 * Slots for one day and one service. Capacity counts concurrent active bookings
 * overlapping the candidate interval.
 */
export async function getAvailability(date: string, serviceId: string, now = new Date()): Promise<{ slots: Slot[]; closed: boolean; reason?: string }> {
  const [settings, service, dayOff] = await Promise.all([
    getSettings(),
    prisma.service.findUnique({ where: { id: serviceId } }),
    prisma.dayOff.findUnique({ where: { date } }),
  ]);
  if (!service || !service.active) return { slots: [], closed: true, reason: "service" };
  if (dayOff) return { slots: [], closed: true, reason: dayOff.reason ?? "dayoff" };

  const bookings = await prisma.booking.findMany({
    where: { date, status: { in: ACTIVE_STATUSES } },
    select: { startTime: true, endTime: true },
  });

  const open = toMin(settings.openTime);
  const close = toMin(settings.closeTime);
  const { date: today, minutes: nowMin } = nowInSpa(now);
  const earliest = date === today ? nowMin + settings.bookingLeadMin : date < today ? Infinity : -Infinity;

  const slots: Slot[] = [];
  for (let s = open; s + service.durationMin <= close; s += settings.slotMinutes) {
    const e = s + service.durationMin;
    const overlapping = bookings.filter((b) => toMin(b.startTime) < e && toMin(b.endTime) > s).length;
    const remaining = Math.max(0, settings.capacity - overlapping);
    const inPast = s < earliest;
    slots.push({ start: toHHMM(s), end: toHHMM(e), available: remaining > 0 && !inPast, remaining });
  }
  return { slots, closed: false };
}

/** Re-check one slot right before insert. */
export async function isSlotFree(tx: typeof prisma, date: string, start: string, end: string, capacity: number, excludeId?: string) {
  const overlapping = await tx.booking.count({
    where: {
      date,
      status: { in: ACTIVE_STATUSES },
      startTime: { lt: end },
      endTime: { gt: start },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
  });
  return overlapping < capacity;
}
