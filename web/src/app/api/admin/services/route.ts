import { prisma } from "@/lib/prisma";
import { serviceSchema } from "@/lib/admin-schemas";
import { adminJson, adminPreflight, adminRoute, readJson } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

export const GET = adminRoute(async (req) => {
  const items = await prisma.service.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  return adminJson(req, { items });
});

export const POST = adminRoute(async (req) => {
  const data = serviceSchema.parse(await readJson(req));
  const exists = await prisma.service.findUnique({ where: { slug: data.slug } });
  if (exists) return adminJson(req, { error: "SLUG_TAKEN", message: "Slug already exists" }, { status: 409 });
  const service = await prisma.service.create({ data });
  return adminJson(req, { service }, { status: 201 });
});
