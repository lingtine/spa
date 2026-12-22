import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ACTIVE_STATUSES } from "@/lib/scheduling/load";
import { adminJson, adminPreflight, adminRoute, readJson } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

const schema = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), reason: z.string().trim().max(200).optional().default("") });

export const GET = adminRoute(async (req) => {
  const items = await prisma.dayOff.findMany({ orderBy: { date: "asc" } });
  return adminJson(req, { items });
});

export const POST = adminRoute(async (req) => {
  const { date, reason } = schema.parse(await readJson(req));
  const dayOff = await prisma.dayOff.upsert({ where: { date }, update: { reason }, create: { date, reason } });
  // Existing bookings stay: the admin moves or cancels them by hand.
  const bookingCount = await prisma.booking.count({ where: { date, status: { in: ACTIVE_STATUSES } } });
  return adminJson(req, { dayOff, bookingCount }, { status: 201 });
});
