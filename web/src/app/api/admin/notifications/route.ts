import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { znsMode } from "@/lib/zns/client";
import { adminJson, adminPreflight, adminRoute } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

const query = z.object({
  status: z.enum(["SENT", "MOCK", "FAILED"]).optional(),
  page: z.coerce.number().int().min(0).default(0),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const GET = adminRoute(async (req) => {
  const params = Object.fromEntries([...new URL(req.url).searchParams].filter(([, v]) => v !== ""));
  const { status, page, pageSize } = query.parse(params);
  const where = status ? { status } : {};
  const [items, total] = await Promise.all([
    prisma.notification.findMany({ where, include: { booking: { include: { service: true } }, customer: { select: { id: true, name: true, phone: true } } }, orderBy: { createdAt: "desc" }, skip: page * pageSize, take: pageSize }),
    prisma.notification.count({ where }),
  ]);
  return adminJson(req, { items, total, znsMode: znsMode() });
});
