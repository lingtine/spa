import { BOOKING_ERROR_STATUS, BookingError, customerCancel } from "@/lib/booking";
import { json, preflight } from "@/lib/api";
import { publicBooking } from "@/lib/serialize";

export const dynamic = "force-dynamic";
export function OPTIONS(req: Request) { return preflight(req); }

export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let phone = "";
  try { phone = ((await req.json()) as { phone?: string }).phone || ""; } catch {}
  if (!phone) return json(req, { error: "phone required" }, { status: 400 });
  try {
    const b = await customerCancel(code, phone);
    return json(req, { booking: publicBooking(b) });
  } catch (e) {
    if (e instanceof BookingError) return json(req, { error: e.code }, { status: BOOKING_ERROR_STATUS[e.code] });
    throw e;
  }
}
