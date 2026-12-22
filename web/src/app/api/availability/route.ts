import { getAvailability } from "@/lib/availability";
import { json, preflight } from "@/lib/api";
import { AddonError, parseAddonParam, resolveAddons } from "@/lib/addons";

export const dynamic = "force-dynamic";
export function OPTIONS(req: Request) { return preflight(req); }

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const date = sp.get("date") || "";
  const serviceId = sp.get("serviceId") || "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !serviceId) return json(req, { error: "date and serviceId required" }, { status: 400 });
  const staffId = sp.get("staffId") || null;
  // `addons`: ids chosen for a new booking. `extraMin`: add-on minutes of a booking being
  // rescheduled (only shapes the grid; reschedule re-checks with the stored minutes).
  let extraMin = Math.min(600, Math.max(0, Math.floor(Number(sp.get("extraMin")) || 0)));
  try { if (sp.get("addons")) extraMin = (await resolveAddons(serviceId, parseAddonParam(sp.get("addons")))).min; }
  catch (e) { if (e instanceof AddonError) return json(req, { error: "ADDON_INVALID" }, { status: 422 }); throw e; }
  const result = await getAvailability(date, serviceId, { staffId, extraMin });
  return json(req, { date, serviceId, ...result });
}
