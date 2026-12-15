import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { nowInSpa } from "@/lib/time";
import { createBooking, createBookingSchema } from "@/lib/booking";
import { adminJson, adminPreflight, adminRoute, readJson } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

const listQuery = z.object({
  /** YYYY-MM-DD, "all" hoặc bỏ trống (= hôm nay). */
  date: z.string().regex(/^(\d{4}-\d{2}-\d{2}|all)$/).optional(),
  status: z.enum(["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"]).optional(),
  source: z.enum(["WEB", "MINIAPP", "ADMIN"]).optional(),
  q: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(0).default(0),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const GET = adminRoute(async (req) => {
  const params = Object.fromEntries([...new URL(req.url).searchParams].filter(([, v]) => v !== ""));
  const { date, status, source, q, page, pageSize } = listQuery.parse(params);
  const day = date === "all" ? undefined : date || nowInSpa().date;

  const where: Prisma.BookingWhereInput = {
    ...(day ? { date: day } : {}),
    ...(status ? { status } : {}),
    ...(source ? { source } : {}),
    ...(q ? { OR: [{ phone: { contains: q } }, { customerName: { contains: q } }, { code: { contains: q.toUpperCase() } }] } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.booking.findMany({ where, include: { service: true }, orderBy: [{ date: "desc" }, { startTime: "asc" }], skip: page * pageSize, take: pageSize }),
    prisma.booking.count({ where }),
  ]);
  return adminJson(req, { items, total, date: day ?? "all" });
});

/** Admin tạo lịch thủ công: bỏ qua kiểm tra giờ đặt trước, trạng thái CONFIRMED. */
export const POST = adminRoute(async (req) => {
  const body = await readJson<Record<string, unknown>>(req);
  const input = createBookingSchema.parse({ ...body, source: "ADMIN", locale: body.locale ?? "vi", zaloUserId: undefined });
  const booking = await createBooking(input, { skipLeadCheck: true });
  return adminJson(req, { booking }, { status: 201 });
});
