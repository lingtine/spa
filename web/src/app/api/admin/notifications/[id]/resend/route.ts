import { resendNotification } from "@/lib/zns/events";
import { adminJson, adminPreflight, adminRoute, HttpError } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

export const POST = adminRoute<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const notification = await resendNotification(id);
  if (notification === null) throw new HttpError(404, "NOT_FOUND");
  // The new row's status is what sendZns got back: SENT, MOCK or FAILED.
  return adminJson(req, { ok: notification.status !== "FAILED", notification: { id: notification.id, status: notification.status, response: notification.response } });
});
