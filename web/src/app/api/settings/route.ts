import { getSettings } from "@/lib/settings";
import { json, preflight } from "@/lib/api";

export const dynamic = "force-dynamic";
export function OPTIONS(req: Request) { return preflight(req); }

export async function GET(req: Request) {
  const s = await getSettings();
  return json(req, { spaName: s.spaName, hotline: s.hotline, address: s.address, openTime: s.openTime, closeTime: s.closeTime, cancelLeadMin: s.cancelLeadMin, maxAdvanceDays: s.maxAdvanceDays, autoConfirm: s.autoConfirm });
}
