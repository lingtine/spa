import { prisma } from "@/lib/prisma";
import { staffSchema } from "@/lib/admin-schemas";
import { adminJson, adminPreflight, adminRoute, HttpError, readJson } from "@/lib/admin-api";
import { serializeStaff, staffInclude } from "@/lib/staff";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

/** Cập nhật một phần. serviceIds / shifts nếu gửi lên thì thay toàn bộ. */
export const PATCH = adminRoute<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const { serviceIds, shifts, ...data } = staffSchema.partial().parse(await readJson(req));
  if (!(await prisma.staff.findUnique({ where: { id } }))) throw new HttpError(404, "NOT_FOUND");
  if (serviceIds) {
    await prisma.staffService.deleteMany({ where: { staffId: id } });
    if (serviceIds.length) await prisma.staffService.createMany({ data: serviceIds.map((serviceId) => ({ staffId: id, serviceId })) });
  }
  if (shifts) {
    await prisma.staffShift.deleteMany({ where: { staffId: id } });
    if (shifts.length) await prisma.staffShift.createMany({ data: shifts.map((s) => ({ ...s, staffId: id })) });
  }
  const staff = await prisma.staff.update({ where: { id }, data, include: staffInclude() });
  return adminJson(req, { staff: serializeStaff(staff) });
});
