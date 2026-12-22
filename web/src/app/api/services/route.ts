import { prisma } from "@/lib/prisma";
import { json, preflight } from "@/lib/api";

export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) { return preflight(req); }

export async function GET(req: Request) {
  const locale = new URL(req.url).searchParams.get("locale") === "en" ? "en" : "vi";
  const services = await prisma.service.findMany({
    where: { active: true, isAddon: false },
    orderBy: [{ sortOrder: "asc" }, { price: "asc" }],
    include: { addons: { include: { addon: true } } },
  });
  const card = (s: (typeof services)[number] | (typeof services)[number]["addons"][number]["addon"]) => ({
    id: s.id, slug: s.slug, category: s.category, price: s.price, durationMin: s.durationMin, imageUrl: s.imageUrl,
    name: locale === "en" ? s.nameEn : s.nameVi,
    description: locale === "en" ? s.descEn : s.descVi,
  });
  return json(req, {
    // Main services; `addons` are the extras each one allows (same therapist, same slot).
    services: services.map((s) => ({
      ...card(s),
      addons: s.addons.map((a) => a.addon).filter((a) => a.active && a.isAddon).sort((a, b) => a.sortOrder - b.sortOrder || a.price - b.price).map(card),
    })),
  });
}
