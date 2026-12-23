import { prisma } from "@/lib/prisma";
import { packageSchema } from "@/lib/packages";
import { adminJson, adminPreflight, adminRoute, HttpError, readJson } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

/** Sửa gói hoặc ngừng bán (active=false). Gói đã bán giữ nguyên tên, số buổi, giá lúc bán. */
export const PATCH = adminRoute<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const data = packageSchema.partial().parse(await readJson(req));
  if (!(await prisma.package.findUnique({ where: { id } }))) throw new HttpError(404, "NOT_FOUND");
  if (data.serviceId) {
    const service = await prisma.service.findUnique({ where: { id: data.serviceId } });
    if (!service || service.isAddon) throw new HttpError(422, "SERVICE_NOT_FOUND");
  }
  const p = await prisma.package.update({
    where: { id },
    data,
    include: { service: { select: { id: true, nameVi: true, nameEn: true, price: true } }, _count: { select: { purchases: true } } },
  });
  const { _count, ...rest } = p;
  return adminJson(req, { package: { ...rest, soldCount: _count.purchases } });
});
