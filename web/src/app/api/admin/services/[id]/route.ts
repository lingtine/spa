import { prisma } from "@/lib/prisma";
import { adminJson, adminPreflight, adminRoute, HttpError, readJson } from "@/lib/admin-api";
import { serviceSchema } from "@/lib/admin-schemas";
import { rulesInclude, setAddonRules, withRules } from "@/lib/service-addons";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

/** Cập nhật một phần (vd: chỉ { active }). */
export const PATCH = adminRoute<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const { addonIds, mainIds, ...data } = serviceSchema.partial().parse(await readJson(req));
  const current = await prisma.service.findUnique({ where: { id } });
  if (!current) throw new HttpError(404, "NOT_FOUND");
  if (data.slug && data.slug !== current.slug && (await prisma.service.findUnique({ where: { slug: data.slug } }))) {
    return adminJson(req, { error: "SLUG_TAKEN", message: "Slug already exists" }, { status: 409 });
  }
  await prisma.service.update({ where: { id }, data });
  const isAddon = data.isAddon ?? current.isAddon;
  // Switching main <-> add-on drops the old side's rules; the new side comes from the body.
  if (data.isAddon !== undefined && data.isAddon !== current.isAddon) await setAddonRules(id, current.isAddon, []);
  const ids = isAddon ? mainIds : addonIds;
  if (ids) await setAddonRules(id, isAddon, ids);
  const service = withRules(await prisma.service.findUniqueOrThrow({ where: { id }, include: rulesInclude }));
  return adminJson(req, { service });
});
