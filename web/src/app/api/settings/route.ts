import { json, preflight } from "@/lib/api";
import { loadPublicSettings } from "@/lib/client-settings.server";

export const dynamic = "force-dynamic";
export function OPTIONS(req: Request) { return preflight(req); }

/**
 * Public settings for the web wizard and the Mini App (shape: PublicSettings in lib/client-settings).
 * `deposit.mode` is NONE when no gateway is configured; `weekHours` uses weekday 0 = Sunday.
 */
export async function GET(req: Request) {
  return json(req, await loadPublicSettings());
}
