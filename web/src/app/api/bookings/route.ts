import { BOOKING_ERROR_STATUS, BookingError, createBooking, createBookingSchema } from "@/lib/booking";
import { json, preflight, rateLimit } from "@/lib/api";
import { verifyZaloSession } from "@/lib/zalo";
import { publicBooking } from "@/lib/serialize";
import { startPayment } from "@/lib/payments/service";

export const dynamic = "force-dynamic";
export function OPTIONS(req: Request) { return preflight(req); }

export async function POST(req: Request) {
  let body: unknown;
  try { body = await req.json(); } catch { return json(req, { error: "invalid json" }, { status: 400 }); }
  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) return json(req, { error: "validation", issues: parsed.error.flatten().fieldErrors }, { status: 422 });

  const input = { ...parsed.data };
  if (input.source === "ADMIN") input.source = "WEB";
  // Mini App sends a signed session; bind the booking to that Zalo user.
  const auth = req.headers.get("authorization");
  const zaloUserId = await verifyZaloSession(auth?.startsWith("Bearer ") ? auth.slice(7) : null);
  input.zaloUserId = zaloUserId ?? undefined;
  if (zaloUserId) input.source = "MINIAPP";

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!(await rateLimit(`ip:${ip}`, 10)) || !(await rateLimit(`phone:${input.phone}`, 5))) return json(req, { error: "rate_limited" }, { status: 429 });

  try {
    const b = await createBooking(input);
    // Deposit required: hand back the gateway URL; the booking stays PENDING until paid.
    const payUrl = b.paymentStatus === "PENDING" ? (await startPayment(b, { origin: new URL(req.url).origin, ip })).payUrl : null;
    return json(req, { booking: publicBooking(b), payUrl }, { status: 201 });
  } catch (e) {
    if (e instanceof BookingError) {
      return json(req, { error: e.code }, { status: BOOKING_ERROR_STATUS[e.code] });
    }
    console.error(e);
    return json(req, { error: "server" }, { status: 500 });
  }
}

