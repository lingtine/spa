import { prisma } from "@/lib/prisma";
import { adminJson, adminPreflight, adminRoute, HttpError, readJson } from "@/lib/admin-api";
import { serviceSchema } from "@/lib/admin-schemas";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

/** Cập nhật một phần (vd: chỉ { active }). */
export const PATCH = adminRoute<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const data = serviceSchema.partial().parse(await readJson(req));
  const current = await prisma.service.findUnique({ where: { id } });
  if (!current) throw new HttpError(404, "NOT_FOUND");
  if (data.slug && data.slug !== current.slug && (await prisma.service.findUnique({ where: { slug: data.slug } }))) {
    return adminJson(req, { error: "SLUG_TAKEN", message: "Slug already exists" }, { status: 409 });
  }
  const service = await prisma.service.update({ where: { id }, data });
  return adminJson(req, { service });
});
