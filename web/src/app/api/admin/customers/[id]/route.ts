import { prisma } from "@/lib/prisma";
import { customerSchema } from "@/lib/admin-schemas";
import { adminJson, adminPreflight, adminRoute, HttpError, readJson } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

/** Hồ sơ khách kèm 100 lịch gần nhất (và đánh giá). */
export const GET = adminRoute<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const customer = await prisma.customer.findUnique({
    where: { id },
    include: { bookings: { include: { service: true, staff: true, review: true }, orderBy: [{ date: "desc" }, { startTime: "desc" }], take: 100 } },
  });
  if (!customer) throw new HttpError(404, "NOT_FOUND");
  return adminJson(req, { customer });
});

/** Sửa tên/email/ghi chú, chặn hoặc bỏ chặn đặt lịch online. */
export const PATCH = adminRoute<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const data = customerSchema.partial().parse(await readJson(req));
  if (!(await prisma.customer.findUnique({ where: { id } }))) throw new HttpError(404, "NOT_FOUND");
  const customer = await prisma.customer.update({ where: { id }, data });
  return adminJson(req, { customer });
});
