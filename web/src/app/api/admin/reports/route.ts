import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { buildReport, daysBetween } from "@/lib/reports";
import { adminJson, adminPreflight, adminRoute, HttpError } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

const query = z.object({ from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) });

/** Báo cáo khoảng ngày: doanh thu, tỉ lệ lấp đầy, no-show, huỷ, đánh giá; theo ngày / dịch vụ / KTV. */
export const GET = adminRoute(async (req) => {
  const { from, to } = query.parse(Object.fromEntries(new URL(req.url).searchParams));
  if (from > to || daysBetween(from, to).length > 366) throw new HttpError(422, "VALIDATION");

  const [bookings, staff, hours, dayOffs, services, settings, reviews, sold] = await Promise.all([
    prisma.booking.findMany({ where: { date: { gte: from, lte: to } }, include: { service: true } }),
    prisma.staff.findMany({ where: { active: true }, include: { shifts: true, timeOff: { where: { date: { gte: from, lte: to } } } }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    prisma.businessHours.findMany(),
    prisma.dayOff.findMany({ where: { date: { gte: from, lte: to } } }),
    prisma.service.findMany({ where: { active: true }, include: { resourceType: true } }),
    getSettings(),
    prisma.review.findMany({ where: { booking: { date: { gte: from, lte: to } } }, include: { booking: { include: { service: true, staff: true } } }, orderBy: { createdAt: "desc" } }),
    // Courses sold in the range (spa time); cancelled ones were refunded.
    prisma.customerPackage.findMany({ where: { cancelledAt: null, createdAt: { gte: new Date(`${from}T00:00:00+07:00`), lte: new Date(`${to}T23:59:59.999+07:00`) } }, select: { price: true } }),
  ]);

  // Without staff, concurrent capacity = all room/bed units in use by active services (+ spa-wide capacity if some have none).
  const rooms = new Map(services.filter((s) => s.resourceType).map((s) => [s.resourceType!.id, s.resourceType!.quantity]));
  const units = [...rooms.values()].reduce((a, b) => a + b, 0) + (services.some((s) => !s.resourceTypeId) ? settings.capacity : 0) || settings.capacity;

  const report = buildReport({
    from,
    to,
    bookings: bookings.map((b) => ({ date: b.date, startTime: b.startTime, endTime: b.endTime, status: b.status, price: (b.customerPackageId ? 0 : b.service.price) + b.addonPrice, serviceId: b.serviceId, serviceName: b.service.nameVi, staffId: b.staffId })),
    staff: staff.map((s) => ({ id: s.id, name: s.name, shifts: s.shifts, timeOff: s.timeOff })),
    hours,
    dayOffs: dayOffs.map((d) => d.date),
    units,
    reviews,
  });

  return adminJson(req, {
    ...report,
    // Visits on a course count 0 in `revenue` (prepaid); the money shows here, on the day the course was sold.
    packages: { sold: sold.length, revenue: sold.reduce((t, p) => t + p.price, 0) },
    reviews: reviews.slice(0, 30).map((r) => ({
      id: r.id, rating: r.rating, comment: r.comment, createdAt: r.createdAt,
      code: r.booking.code, customerName: r.booking.customerName, service: r.booking.service.nameVi, serviceId: r.booking.serviceId, staff: r.booking.staff?.name ?? null, date: r.booking.date,
    })),
  });
});
