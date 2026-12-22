import { z } from "zod";
import { changeStatus, rescheduleBooking, settleDeposit } from "@/lib/booking";
import { adminJson, adminPreflight, adminRoute, readJson } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

const schema = z.union([
  z.object({ status: z.enum(["CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"]) }),
  z.object({ paymentStatus: z.enum(["REFUNDED", "FORFEITED"]) }),
  z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), startTime: z.string().regex(/^\d{2}:\d{2}$/), staffId: z.string().min(1).optional() }),
]);

/**
 * { status }: đổi trạng thái theo luồng cho phép (PENDING→CONFIRMED/CANCELLED, CONFIRMED→COMPLETED/NO_SHOW/CANCELLED).
 * { date, startTime }: đổi lịch (admin không bị giới hạn hạn chót / số lần).
 * { paymentStatus }: chốt tiền cọc đang chờ hoàn (REFUNDED / FORFEITED).
 */
export const PATCH = adminRoute<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const body = schema.parse(await readJson(req));
  const booking =
    "status" in body ? await changeStatus(id, body.status)
    : "paymentStatus" in body ? await settleDeposit(id, body.paymentStatus)
    : await rescheduleBooking(id, body, { admin: true });
  return adminJson(req, { booking });
});
