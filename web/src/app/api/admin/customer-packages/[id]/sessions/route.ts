import { deductSession, sessionSchema } from "@/lib/packages";
import { adminJson, adminPreflight, adminRoute, readJson } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

/** Trừ tay một buổi (khách đến không đặt lịch). */
export const POST = adminRoute<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { note } = sessionSchema.parse(await readJson(req).catch(() => ({})));
  const customerPackage = await deductSession((await params).id, note);
  return adminJson(req, { customerPackage }, { status: 201 });
});
