import { resendNotification } from "@/lib/zns/events";
import { adminJson, adminPreflight, adminRoute, HttpError } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

export const POST = adminRoute<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const result = await resendNotification(id);
  if (result === null) throw new HttpError(404, "NOT_FOUND");
  return adminJson(req, { ok: true });
});
