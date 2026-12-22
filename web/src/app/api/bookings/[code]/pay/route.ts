import { prisma } from "@/lib/prisma";
import { json, preflight, rateLimit } from "@/lib/api";
import { BOOKING_ERROR_STATUS, BookingError } from "@/lib/booking";
import { startPayment } from "@/lib/payments/service";

export const dynamic = "force-dynamic";
export function OPTIONS(req: Request) { return preflight(req); }

/** New payment link for an unpaid deposit (customer closed the gateway, link expired…). */
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "127.0.0.1";
  if (!(await rateLimit(`pay:${ip}`, 10))) return json(req, { error: "rate_limited" }, { status: 429 });
  const booking = await prisma.booking.findUnique({ where: { code: code.toUpperCase() }, include: { service: true } });
  if (!booking) return json(req, { error: "NOT_FOUND" }, { status: 404 });
  try {
    const { payUrl } = await startPayment(booking, { origin: new URL(req.url).origin, ip });
    return json(req, { payUrl });
  } catch (e) {
    if (e instanceof BookingError) return json(req, { error: e.code }, { status: BOOKING_ERROR_STATUS[e.code] });
    throw e;
  }
}
