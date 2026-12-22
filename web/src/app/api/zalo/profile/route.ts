import { ZodError } from "zod";
import { json, preflight } from "@/lib/api";
import { verifyZaloSession } from "@/lib/zalo";
import { getZaloProfile, profileSchema, ProfileError, saveZaloProfile } from "@/lib/zalo-profile";

export const dynamic = "force-dynamic";
export function OPTIONS(req: Request) { return preflight(req); }

async function user(req: Request) {
  const auth = req.headers.get("authorization");
  return verifyZaloSession(auth?.startsWith("Bearer ") ? auth.slice(7) : null);
}

/** The signed-in Zalo user's profile (null when nothing is on file yet). */
export async function GET(req: Request) {
  const zaloUserId = await user(req);
  if (!zaloUserId) return json(req, { error: "unauthorized" }, { status: 401 });
  return json(req, { profile: await getZaloProfile(zaloUserId) });
}

/** Body: { name, phone, email?, birthday? (YYYY-MM-DD), gender? (FEMALE|MALE|OTHER) }. */
export async function POST(req: Request) {
  const zaloUserId = await user(req);
  if (!zaloUserId) return json(req, { error: "unauthorized" }, { status: 401 });
  let body: unknown = {};
  try { body = await req.json(); } catch {}
  try {
    return json(req, { profile: await saveZaloProfile(zaloUserId, profileSchema.parse(body)) });
  } catch (e) {
    if (e instanceof ZodError) return json(req, { error: "VALIDATION", issues: e.flatten().fieldErrors }, { status: 422 });
    if (e instanceof ProfileError) return json(req, { error: e.message }, { status: 409 });
    throw e;
  }
}
