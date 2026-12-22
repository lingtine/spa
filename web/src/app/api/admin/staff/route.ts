import { prisma } from "@/lib/prisma";
import { serializeStaff, staffInclude } from "@/lib/staff";
import { staffSchema } from "@/lib/admin-schemas";
import { adminJson, adminPreflight, adminRoute, readJson } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

/** Kỹ thuật viên kèm dịch vụ làm được, ca làm và ngày nghỉ sắp tới. */
export const GET = adminRoute(async (req) => {
  const items = await prisma.staff.findMany({ include: staffInclude(), orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  return adminJson(req, { items: items.map(serializeStaff) });
});

export const POST = adminRoute(async (req) => {
  const { serviceIds, shifts, ...data } = staffSchema.parse(await readJson(req));
  const staff = await prisma.staff.create({
    data: { ...data, services: { create: serviceIds.map((serviceId) => ({ serviceId })) }, shifts: { create: shifts } },
    include: staffInclude(),
  });
  return adminJson(req, { staff: serializeStaff(staff) }, { status: 201 });
});
