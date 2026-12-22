import { json, preflight } from "@/lib/api";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export function OPTIONS(req: Request) { return preflight(req); }

/** Privacy policy and terms of use (edited in admin > Settings), for the Mini App. */
export async function GET(req: Request) {
  const s = await getSettings();
  return json(req, { privacy: s.privacyPolicy, terms: s.termsOfUse, spaName: s.spaName });
}
