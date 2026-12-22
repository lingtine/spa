import { getAvailability } from "@/lib/availability";
import { json, preflight } from "@/lib/api";

export const dynamic = "force-dynamic";
export function OPTIONS(req: Request) { return preflight(req); }

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const date = sp.get("date") || "";
  const serviceId = sp.get("serviceId") || "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !serviceId) return json(req, { error: "date and serviceId required" }, { status: 400 });
  const staffId = sp.get("staffId") || null;
  const result = await getAvailability(date, serviceId, { staffId });
  return json(req, { date, serviceId, ...result });
}
