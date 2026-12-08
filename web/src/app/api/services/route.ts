import { prisma } from "@/lib/prisma";
import { json, preflight } from "@/lib/api";

export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) { return preflight(req); }

export async function GET(req: Request) {
  const locale = new URL(req.url).searchParams.get("locale") === "en" ? "en" : "vi";
  const services = await prisma.service.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { price: "asc" }] });
  return json(req, {
    services: services.map((s) => ({
      id: s.id, slug: s.slug, category: s.category, price: s.price, durationMin: s.durationMin, imageUrl: s.imageUrl,
      name: locale === "en" ? s.nameEn : s.nameVi,
      description: locale === "en" ? s.descEn : s.descVi,
    })),
  });
}
