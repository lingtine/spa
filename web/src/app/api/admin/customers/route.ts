import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { adminJson, adminPreflight, adminRoute } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

const query = z.object({
  q: z.string().trim().max(80).optional(),
  filter: z.enum(["blocked", "noshow", "regular"]).optional(),
  page: z.coerce.number().int().min(0).default(0),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
});

/** Danh sách khách: tìm theo SĐT/tên; lọc bị chặn, có no-show, khách quen (≥3 lần). */
export const GET = adminRoute(async (req) => {
  const params = Object.fromEntries([...new URL(req.url).searchParams].filter(([, v]) => v !== ""));
  const { q, filter, page, pageSize } = query.parse(params);
  const where: Prisma.CustomerWhereInput = {
    ...(q ? { OR: [{ phone: { contains: q } }, { name: { contains: q } }] } : {}),
    ...(filter === "blocked" ? { blocked: true } : filter === "noshow" ? { noShowCount: { gt: 0 } } : filter === "regular" ? { visitCount: { gte: 3 } } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.customer.findMany({ where, orderBy: [{ updatedAt: "desc" }], skip: page * pageSize, take: pageSize }),
    prisma.customer.count({ where }),
  ]);
  return adminJson(req, { items, total });
});
