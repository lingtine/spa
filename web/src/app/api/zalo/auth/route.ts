import { json, preflight } from "@/lib/api";
import { resolveZaloUser, signZaloSession } from "@/lib/zalo";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export function OPTIONS(req: Request) { return preflight(req); }

/**
 * Body: { accessToken, phoneToken? }
 * In dev (no ZALO_APP_SECRET) accepts { devUserId, devName, devPhone } to simulate.
 */
export async function POST(req: Request) {
  let body: { accessToken?: string; phoneToken?: string; devUserId?: string; devName?: string; devPhone?: string } = {};
  try { body = await req.json(); } catch {}

  let profile: { zaloUserId: string; name: string; phone?: string };
  if (body.devUserId && process.env.NODE_ENV !== "production") {
    profile = { zaloUserId: body.devUserId, name: body.devName || "Khách Zalo", phone: body.devPhone };
  } else if (body.accessToken) {
    try { profile = await resolveZaloUser(body.accessToken, body.phoneToken); }
    catch (e) { return json(req, { error: "zalo_auth_failed", detail: String(e) }, { status: 401 }); }
  } else {
    return json(req, { error: "accessToken required" }, { status: 400 });
  }

  // Fill phone from a previous booking if Zalo did not return one.
  if (!profile.phone) {
    const last = await prisma.booking.findFirst({ where: { zaloUserId: profile.zaloUserId }, orderBy: { createdAt: "desc" } });
    profile.phone = last?.phone;
  }
  const session = await signZaloSession(profile.zaloUserId);
  return json(req, { session, profile });
}
