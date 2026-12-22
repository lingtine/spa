import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { businessHoursSchema } from "@/lib/admin-schemas";
import { adminJson, adminPreflight, adminRoute, readJson } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

async function listHours() {
  const rows = await prisma.businessHours.findMany({ orderBy: { weekday: "asc" } });
  if (rows.length === 7) return rows;
  const s = await getSettings();
  return Array.from({ length: 7 }, (_, weekday) => rows.find((r) => r.weekday === weekday) ?? { weekday, closed: false, openTime: s.openTime, closeTime: s.closeTime, breakStart: null, breakEnd: null });
}

/** Giờ mở cửa 7 ngày (0 = Chủ nhật). */
export const GET = adminRoute(async (req) => adminJson(req, { items: await listHours() }));

export const PUT = adminRoute(async (req) => {
  const items = businessHoursSchema.parse(await readJson(req));
  if (new Set(items.map((d) => d.weekday)).size !== 7) return adminJson(req, { error: "VALIDATION", message: "need one row per weekday" }, { status: 422 });
  for (const { weekday, ...d } of items) {
    const data = { ...d, breakStart: d.breakStart ?? null, breakEnd: d.breakEnd ?? null };
    await prisma.businessHours.upsert({ where: { weekday }, update: data, create: { weekday, ...data } });
  }
  // The landing page shows one range: keep Setting.openTime/closeTime at the widest open day.
  const open = items.filter((d) => !d.closed);
  if (open.length) {
    await prisma.setting.update({
      where: { id: 1 },
      data: { openTime: open.map((d) => d.openTime).sort()[0], closeTime: open.map((d) => d.closeTime).sort().at(-1)! },
    });
  }
  return adminJson(req, { items: await listHours() });
});
