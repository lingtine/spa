import { lookupBooking } from "@/lib/booking";
import { json, preflight } from "@/lib/api";
import { publicBooking } from "@/lib/serialize";

export const dynamic = "force-dynamic";
export function OPTIONS(req: Request) { return preflight(req); }

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const code = sp.get("code") || "";
  const phone = sp.get("phone") || "";
  if (!code || !phone) return json(req, { error: "code and phone required" }, { status: 400 });
  const b = await lookupBooking(code, phone);
  if (!b) return json(req, { error: "NOT_FOUND" }, { status: 404 });
  return json(req, { booking: publicBooking(b) });
}
