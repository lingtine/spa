import { z } from "zod";
import { changeStatus } from "@/lib/booking";
import { adminJson, adminPreflight, adminRoute, readJson } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

const schema = z.object({ status: z.enum(["CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"]) });

/** Đổi trạng thái theo luồng cho phép (PENDING→CONFIRMED/CANCELLED, CONFIRMED→COMPLETED/NO_SHOW/CANCELLED). */
export const PATCH = adminRoute<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const { status } = schema.parse(await readJson(req));
  const booking = await changeStatus(id, status);
  return adminJson(req, { booking });
});
