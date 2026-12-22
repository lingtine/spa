import { prisma } from "@/lib/prisma";
import { adminJson, adminPreflight, adminRoute } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

export const DELETE = adminRoute<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  await prisma.staffTimeOff.delete({ where: { id } }).catch(() => null);
  return adminJson(req, { ok: true });
});
