import { prisma } from "@/lib/prisma";
import { timeOffSchema } from "@/lib/admin-schemas";
import { adminJson, adminPreflight, adminRoute, HttpError, readJson } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

/** Thêm ngày nghỉ cho KTV. Không có start/end = nghỉ cả ngày. */
export const POST = adminRoute<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const data = timeOffSchema.parse(await readJson(req));
  if (!(await prisma.staff.findUnique({ where: { id } }))) throw new HttpError(404, "NOT_FOUND");
  const timeOff = await prisma.staffTimeOff.create({ data: { staffId: id, date: data.date, start: data.start ?? null, end: data.end ?? null, reason: data.reason ?? null } });
  return adminJson(req, { timeOff }, { status: 201 });
});
