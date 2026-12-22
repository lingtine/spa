import { prisma } from "@/lib/prisma";
import { resourceSchema } from "@/lib/admin-schemas";
import { adminJson, adminPreflight, adminRoute, HttpError, readJson } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

export const PATCH = adminRoute<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const data = resourceSchema.partial().parse(await readJson(req));
  if (!(await prisma.resourceType.findUnique({ where: { id } }))) throw new HttpError(404, "NOT_FOUND");
  const r = await prisma.resourceType.update({ where: { id }, data, include: { _count: { select: { services: true } } } });
  const { _count, ...resource } = r;
  return adminJson(req, { resource: { ...resource, serviceCount: _count.services } });
});

/** Chỉ xoá được khi không dịch vụ nào dùng. */
export const DELETE = adminRoute<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const inUse = await prisma.service.count({ where: { resourceTypeId: id } });
  if (inUse > 0) return adminJson(req, { error: "IN_USE", message: "Resource type is used by services" }, { status: 409 });
  await prisma.resourceType.delete({ where: { id } }).catch(() => null);
  return adminJson(req, { ok: true });
});
