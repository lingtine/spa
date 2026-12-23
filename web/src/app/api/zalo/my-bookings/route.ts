import { json, preflight } from "@/lib/api";
import { verifyZaloSession } from "@/lib/zalo";
import { prisma } from "@/lib/prisma";
import { publicBooking } from "@/lib/serialize";

export const dynamic = "force-dynamic";
export function OPTIONS(req: Request) { return preflight(req); }

export async function GET(req: Request) {
  const auth = req.headers.get("authorization");
  const zaloUserId = await verifyZaloSession(auth?.startsWith("Bearer ") ? auth.slice(7) : null);
  if (!zaloUserId) return json(req, { error: "unauthorized" }, { status: 401 });
  const bookings = await prisma.booking.findMany({ where: { zaloUserId }, include: { service: true, staff: true, addons: true, customerPackage: { select: { id: true, nameVi: true, nameEn: true, totalSessions: true } } }, orderBy: [{ date: "desc" }, { startTime: "desc" }], take: 50 });
  return json(req, { bookings: bookings.map(publicBooking) });
}
