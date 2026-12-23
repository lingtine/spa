import { restoreSession } from "@/lib/packages";
import { adminJson, adminPreflight, adminRoute } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

/** Hoàn lại một buổi đã trừ (trừ nhầm). */
export const DELETE = adminRoute<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const customerPackage = await restoreSession((await params).id);
  return adminJson(req, { customerPackage });
});
