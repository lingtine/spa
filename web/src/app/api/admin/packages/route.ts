import { prisma } from "@/lib/prisma";
import { packageSchema } from "@/lib/packages";
import { adminJson, adminPreflight, adminRoute, HttpError, readJson } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

/** Bảng giá liệu trình (gói buổi trả trước) kèm số gói đã bán. */
export const GET = adminRoute(async (req) => {
  const rows = await prisma.package.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: { service: { select: { id: true, nameVi: true, nameEn: true, price: true } }, _count: { select: { purchases: true } } },
  });
  return adminJson(req, { items: rows.map(({ _count, ...p }) => ({ ...p, soldCount: _count.purchases })) });
});

export const POST = adminRoute(async (req) => {
  const data = packageSchema.parse(await readJson(req));
  const service = await prisma.service.findUnique({ where: { id: data.serviceId } });
  // A course is sessions of a main service; add-ons are booked on top of a visit.
  if (!service || service.isAddon) throw new HttpError(422, "SERVICE_NOT_FOUND");
  const created = await prisma.package.create({ data: { ...data, nameEn: data.nameEn || data.nameVi }, include: { service: { select: { id: true, nameVi: true, nameEn: true, price: true } } } });
  return adminJson(req, { package: { ...created, soldCount: 0 } }, { status: 201 });
});
