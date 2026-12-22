import { BOOKING_ERROR_STATUS, BookingError, customerReschedule, phoneSchema, rescheduleSchema } from "@/lib/booking";
import { json, preflight, rateLimit } from "@/lib/api";
import { publicBooking } from "@/lib/serialize";

export const dynamic = "force-dynamic";
export function OPTIONS(req: Request) { return preflight(req); }

/** Customer moves their own booking: body { phone, date, startTime }. */
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let body: unknown;
  try { body = await req.json(); } catch { return json(req, { error: "invalid json" }, { status: 400 }); }
  const parsed = rescheduleSchema.extend({ phone: phoneSchema }).safeParse(body);
  if (!parsed.success) return json(req, { error: "validation", issues: parsed.error.flatten().fieldErrors }, { status: 422 });
  if (!(await rateLimit(`reschedule:${parsed.data.phone}`, 5))) return json(req, { error: "rate_limited" }, { status: 429 });
  try {
    const b = await customerReschedule(code, parsed.data.phone, parsed.data);
    return json(req, { booking: publicBooking(b) });
  } catch (e) {
    if (e instanceof BookingError) return json(req, { error: e.code }, { status: BOOKING_ERROR_STATUS[e.code] });
    throw e;
  }
}
