import { prisma } from "@/lib/prisma";
import { json, preflight } from "@/lib/api";

export const dynamic = "force-dynamic";
export function OPTIONS(req: Request) { return preflight(req); }

/** Active therapists, optionally only those who do `serviceId`. Empty list = the spa does not track staff. */
export async function GET(req: Request) {
  const serviceId = new URL(req.url).searchParams.get("serviceId");
  const staff = await prisma.staff.findMany({
    where: { active: true, ...(serviceId ? { services: { some: { serviceId } } } : {}) },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, avatarUrl: true, bio: true },
  });
  return json(req, { staff });
}
