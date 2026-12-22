import { prisma } from "@/lib/prisma";
import { resourceSchema } from "@/lib/admin-schemas";
import { adminJson, adminPreflight, adminRoute, readJson } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

/** Loại phòng/giường kèm số dịch vụ đang dùng. */
export const GET = adminRoute(async (req) => {
  const items = await prisma.resourceType.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { services: true } } } });
  return adminJson(req, { items: items.map(({ _count, ...r }) => ({ ...r, serviceCount: _count.services })) });
});

export const POST = adminRoute(async (req) => {
  const data = resourceSchema.parse(await readJson(req));
  const resource = await prisma.resourceType.create({ data });
  return adminJson(req, { resource: { ...resource, serviceCount: 0 } }, { status: 201 });
});
