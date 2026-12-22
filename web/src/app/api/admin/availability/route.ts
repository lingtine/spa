import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { nowInSpa, toMin } from "@/lib/time";
import { computeSlots } from "@/lib/scheduling/engine";
import { loadDay } from "@/lib/scheduling/load";
import { adminJson, adminPreflight, adminRoute } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

const query = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  serviceId: z.string().min(1),
  staffId: z.string().min(1).optional(),
  /** Rescheduling: the booking being moved does not block its own slot. */
  excludeBookingId: z.string().min(1).optional(),
});

/**
 * Slot picker for admin dialogs: same engine as the public API, but without lead time /
 * booking horizon (admins may book anything), plus the therapists who do the service.
 * `past` marks slots that already started today.
 */
export const GET = adminRoute(async (req) => {
  const params = Object.fromEntries([...new URL(req.url).searchParams].filter(([, v]) => v !== ""));
  const { date, serviceId, staffId, excludeBookingId } = query.parse(params);
  const [day, staff] = await Promise.all([
    loadDay(date, serviceId, { staffId, excludeBookingId, ignoreLead: true }),
    prisma.staff.findMany({
      where: { active: true, services: { some: { serviceId } } },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
  ]);
  if (!day) return adminJson(req, { date, closed: true, reason: "SERVICE", slots: [], staff, staffTracked: false });

  const staffTracked = day.input.staff.length > 0;
  const r = computeSlots(day.input);
  const { date: today, minutes } = nowInSpa();
  const slots = r.slots.map((s) => ({ ...s, past: date < today || (date === today && toMin(s.start) < minutes) }));
  return adminJson(req, {
    date,
    closed: r.closed,
    reason: r.closed ? r.reason : undefined,
    dayOffReason: day.dayOff?.reason ?? null,
    slots,
    staff,
    staffTracked,
    service: { id: day.service.id, durationMin: day.service.durationMin, price: day.service.price },
  });
});
