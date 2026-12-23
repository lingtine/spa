import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { changeStatus, rescheduleBooking, setBookingPackage, settleDeposit } from "@/lib/booking";
import { adminJson, adminPreflight, adminRoute, HttpError, readJson } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

const schema = z.union([
  z.object({
    status: z.enum(["CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"]),
    /** false = do not send the customer a ZNS for this change. */
    notify: z.boolean().optional(),
    /** Free-text reason when cancelling; stored as "ADMIN: <reason>". */
    reason: z.string().trim().max(200).optional(),
  }),
  z.object({ paymentStatus: z.enum(["REFUNDED", "FORFEITED"]) }),
  /** Pay the visit from a treatment course, or take it off the course (null). */
  z.object({ customerPackageId: z.string().min(1).nullable() }),
  z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), startTime: z.string().regex(/^\d{2}:\d{2}$/), staffId: z.string().min(1).optional() }),
]);

/** One booking with everything the detail drawer shows: customer summary and its ZNS log. */
export const GET = adminRoute<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: {
      service: true,
      staff: true,
      addons: true,
      customerPackage: { select: { id: true, nameVi: true, nameEn: true, totalSessions: true } },
      customer: true,
      review: true,
      notifications: { orderBy: { createdAt: "desc" }, take: 50 },
    },
  });
  if (!booking) throw new HttpError(404, "NOT_FOUND");
  return adminJson(req, { booking });
});

/**
 * { status, notify?, reason? }: đổi trạng thái theo luồng cho phép (PENDING→CONFIRMED/CANCELLED, CONFIRMED→COMPLETED/NO_SHOW/CANCELLED).
 * { date, startTime, staffId? }: đổi lịch (admin không bị giới hạn hạn chót / số lần).
 * { paymentStatus }: chốt tiền cọc đang chờ hoàn (REFUNDED / FORFEITED).
 * { customerPackageId }: trừ lịch vào liệu trình của khách, hoặc gỡ khỏi liệu trình (null).
 */
export const PATCH = adminRoute<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const body = schema.parse(await readJson(req));
  const booking =
    "status" in body
      ? await changeStatus(id, body.status, {
          notify: body.notify,
          ...(body.status === "CANCELLED" ? { cancelReason: body.reason ? `ADMIN: ${body.reason}` : "ADMIN" } : {}),
        })
      : "paymentStatus" in body
        ? await settleDeposit(id, body.paymentStatus)
        : "customerPackageId" in body
          ? await setBookingPackage(id, body.customerPackageId)
          : await rescheduleBooking(id, body, { admin: true });
  return adminJson(req, { booking });
});
