import { json, preflight } from "@/lib/api";
import { resolveZaloUser, signZaloSession } from "@/lib/zalo";
import { prisma } from "@/lib/prisma";
import { findLinkedCustomer, type ZaloProfile } from "@/lib/zalo-profile";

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
  const dev = !!body.devUserId && process.env.NODE_ENV !== "production";
  if (body.devUserId && process.env.NODE_ENV !== "production") {
    profile = { zaloUserId: body.devUserId, name: body.devName || "Khách Zalo", phone: body.devPhone };
  } else if (body.accessToken) {
    try { profile = await resolveZaloUser(body.accessToken, body.phoneToken); }
    catch (e) { return json(req, { error: "zalo_auth_failed", detail: String(e) }, { status: 401 }); }
  } else {
    return json(req, { error: "accessToken required" }, { status: 400 });
  }

  // A customer row linked to this Zalo user (saved from the Mini App profile, or a booking
  // made while signed in) wins over Zalo's display name; otherwise fill the phone from a
  // previous booking if Zalo did not return one.
  const linked = await findLinkedCustomer(profile.zaloUserId);
  const out: ZaloProfile | typeof profile = linked
    ? { zaloUserId: profile.zaloUserId, name: linked.name, phone: linked.phone, email: linked.email, birthday: linked.birthday, gender: linked.gender }
    : profile;
  if (!out.phone) {
    const last = await prisma.booking.findFirst({ where: { zaloUserId: profile.zaloUserId }, orderBy: { createdAt: "desc" } });
    out.phone = last?.phone;
  }
  // Only a number Zalo returned counts as verified (it unlocks the customer's treatment
  // courses). Dev logins have no Zalo behind them: trust the simulated or linked number.
  const verifiedPhone = profile.phone ?? (dev ? linked?.phone : undefined);
  const session = await signZaloSession(profile.zaloUserId, verifiedPhone);
  return json(req, { session, profile: out });
}
