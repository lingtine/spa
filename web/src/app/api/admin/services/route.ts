import { prisma } from "@/lib/prisma";
import { serviceSchema } from "@/lib/admin-schemas";
import { adminJson, adminPreflight, adminRoute, readJson } from "@/lib/admin-api";
import { rulesInclude, setAddonRules, withRules } from "@/lib/service-addons";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

export const GET = adminRoute(async (req) => {
  const items = await prisma.service.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], include: rulesInclude });
  return adminJson(req, { items: items.map(withRules) });
});

export const POST = adminRoute(async (req) => {
  const { addonIds, mainIds, ...data } = serviceSchema.parse(await readJson(req));
  const exists = await prisma.service.findUnique({ where: { slug: data.slug } });
  if (exists) return adminJson(req, { error: "SLUG_TAKEN", message: "Slug already exists" }, { status: 409 });
  const created = await prisma.service.create({ data });
  const ids = data.isAddon ? mainIds : addonIds;
  if (ids) await setAddonRules(created.id, !!data.isAddon, ids);
  const service = withRules(await prisma.service.findUniqueOrThrow({ where: { id: created.id }, include: rulesInclude }));
  return adminJson(req, { service }, { status: 201 });
});
