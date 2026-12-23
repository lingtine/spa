import { addDays, format } from "date-fns";
import { prisma } from "@/lib/prisma";
import { nowInSpa, toMin } from "@/lib/time";
import { znsMode } from "@/lib/zns/client";
import { adminJson, adminPreflight, adminRoute } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

export const GET = adminRoute(async (req) => {
  const { date: today, minutes } = nowInSpa();
  const from = format(addDays(new Date(`${today}T00:00:00`), -6), "yyyy-MM-dd");

  const [todays, pending, failed, week, refundPending] = await Promise.all([
    prisma.booking.findMany({ where: { date: today, status: { not: "CANCELLED" } }, include: { service: true, staff: true, addons: true, customerPackage: { select: { id: true, nameVi: true, nameEn: true, totalSessions: true } } }, orderBy: { startTime: "asc" } }),
    prisma.booking.count({ where: { status: "PENDING", date: { gte: today } } }),
    prisma.notification.count({ where: { status: "FAILED", createdAt: { gte: new Date(`${today}T00:00:00+07:00`) } } }),
    prisma.booking.findMany({ where: { date: { gte: from, lte: today } }, select: { date: true, status: true, addonPrice: true, customerPackageId: true, service: { select: { price: true } } } }),
    prisma.booking.count({ where: { paymentStatus: "REFUND_PENDING" } }),
  ]);

  const upcoming = todays.filter((b) => {
    const s = toMin(b.startTime);
    return s >= minutes && s <= minutes + 120 && b.status !== "COMPLETED";
  }).length;

  // 7 ngày gần nhất: số lịch (trừ huỷ) và doanh thu dự kiến (CONFIRMED + COMPLETED).
  const days = Array.from({ length: 7 }, (_, i) => format(addDays(new Date(`${from}T00:00:00`), i), "yyyy-MM-dd"));
  const last7 = days.map((date) => {
    const rows = week.filter((b) => b.date === date);
    return {
      date,
      bookings: rows.filter((b) => b.status !== "CANCELLED").length,
      revenue: rows.filter((b) => b.status === "CONFIRMED" || b.status === "COMPLETED").reduce((s, b) => s + (b.customerPackageId ? 0 : b.service.price) + b.addonPrice, 0),
    };
  });

  return adminJson(req, {
    today,
    znsMode: znsMode(),
    stats: { todayBookings: todays.length, pending, upcoming, znsFailed: failed, refundPending },
    todays,
    last7,
  });
});
