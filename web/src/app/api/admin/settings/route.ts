import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { settingsSchema } from "@/lib/admin-schemas";
import { adminJson, adminPreflight, adminRoute, readJson } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

export const GET = adminRoute(async (req) => adminJson(req, { settings: await getSettings() }));

export const PUT = adminRoute(async (req) => {
  const data = settingsSchema.parse(await readJson(req));
  if (data.openTime && data.closeTime && data.openTime >= data.closeTime) return adminJson(req, { error: "VALIDATION", message: "openTime must be before closeTime" }, { status: 422 });
  if (data.depositType === "PERCENT" && (data.depositValue ?? 0) > 100) return adminJson(req, { error: "VALIDATION", message: "depositValue must be at most 100 percent", errors: { depositValue: ["max 100"] } }, { status: 422 });
  const settings = await prisma.setting.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  return adminJson(req, { settings });
});
