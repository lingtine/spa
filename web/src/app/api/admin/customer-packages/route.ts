import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { nowInSpa } from "@/lib/time";
import { normalizePhone } from "@/lib/client-format";
import { listCustomerPackages, sellPackage, sellPackageSchema } from "@/lib/packages";
import { adminJson, adminPreflight, adminRoute, readJson } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

const query = z.object({
  customerId: z.string().optional(),
  /** Exact phone: courses of that customer (manual booking dialog). */
  phone: z.string().optional(),
  serviceId: z.string().optional(),
  /** open = not cancelled and not expired; closed = cancelled or expired. */
  status: z.enum(["open", "closed"]).optional(),
  /** 1 = only courses with a session that can be booked today. */
  usable: z.enum(["1"]).optional(),
  q: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(0).default(0),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
});

/** Liệu trình khách đã mua, kèm số buổi đã dùng / đã đặt / còn lại. */
export const GET = adminRoute(async (req) => {
  const params = Object.fromEntries([...new URL(req.url).searchParams].filter(([, v]) => v !== ""));
  const { customerId, phone, serviceId, status, usable, q, page, pageSize } = query.parse(params);
  const today = nowInSpa().date;
  const notExpired: Prisma.CustomerPackageWhereInput = { OR: [{ expiresOn: null }, { expiresOn: { gte: today } }] };
  const where: Prisma.CustomerPackageWhereInput = {
    ...(customerId ? { customerId } : {}),
    ...(phone ? { customer: { phone: normalizePhone(phone) } } : {}),
    ...(serviceId ? { serviceId } : {}),
    ...(status === "open" || usable ? { cancelledAt: null, AND: [notExpired] } : {}),
    ...(status === "closed" ? { OR: [{ cancelledAt: { not: null } }, { expiresOn: { lt: today } }] } : {}),
    ...(q ? { AND: [{ OR: [{ nameVi: { contains: q } }, { customer: { name: { contains: q } } }, { customer: { phone: { contains: q } } }] }] } : {}),
  };
  const [items, total] = await Promise.all([
    listCustomerPackages(where, { skip: page * pageSize, take: pageSize }),
    prisma.customerPackage.count({ where }),
  ]);
  return adminJson(req, usable ? { items: items.filter((p) => p.available > 0), total } : { items, total });
});

/** Bán liệu trình tại quầy: tạo/cập nhật khách theo SĐT, cộng tiền vào tổng chi tiêu. */
export const POST = adminRoute(async (req) => {
  const input = sellPackageSchema.parse(await readJson(req));
  const customerPackage = await sellPackage(input);
  return adminJson(req, { customerPackage }, { status: 201 });
});
