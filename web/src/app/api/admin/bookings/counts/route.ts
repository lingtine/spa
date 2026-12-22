import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { nowInSpa } from "@/lib/time";
import { ACTIVE_STATUSES } from "@/lib/scheduling/load";
import { adminJson, adminPreflight, adminRoute } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

const query = z.object({
  staffId: z.string().min(1).optional(),
  serviceId: z.string().min(1).optional(),
  /** Only this date (e.g. before marking it a day off). */
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

/**
 * Small counters for badges and confirmations:
 *  - pending / refundPending: spa-wide, for the nav and overview;
 *  - upcoming: PENDING/CONFIRMED bookings from now on (or on `date`), optionally for one staff/service.
 */
export const GET = adminRoute(async (req) => {
  const params = Object.fromEntries([...new URL(req.url).searchParams].filter(([, v]) => v !== ""));
  const { staffId, serviceId, date } = query.parse(params);
  const { date: today, minutes } = nowInSpa();
  const nowHHMM = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

  const upcomingWhere: Prisma.BookingWhereInput = {
    status: { in: ACTIVE_STATUSES },
    ...(staffId ? { staffId } : {}),
    ...(serviceId ? { serviceId } : {}),
    ...(date ? { date } : { OR: [{ date: { gt: today } }, { date: today, startTime: { gte: nowHHMM } }] }),
  };

  const [pending, refundPending, upcoming] = await Promise.all([
    prisma.booking.count({ where: { status: "PENDING", date: { gte: today } } }),
    prisma.booking.count({ where: { paymentStatus: "REFUND_PENDING" } }),
    prisma.booking.count({ where: upcomingWhere }),
  ]);
  return adminJson(req, { pending, refundPending, upcoming });
});
