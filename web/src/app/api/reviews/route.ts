import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { json, preflight } from "@/lib/api";
import { verifyReviewToken } from "@/lib/review";

export const dynamic = "force-dynamic";
export function OPTIONS(req: Request) { return preflight(req); }

const schema = z.object({
  code: z.string().trim().toUpperCase(),
  token: z.string().min(10),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().or(z.literal("")),
});

/** One review per completed booking, authorised by the signed link from the REVIEW ZNS. */
export async function POST(req: Request) {
  let body: unknown;
  try { body = await req.json(); } catch { return json(req, { error: "invalid json" }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return json(req, { error: "validation", issues: parsed.error.flatten().fieldErrors }, { status: 422 });
  const { code, token, rating, comment } = parsed.data;
  if (!(await verifyReviewToken(code, token))) return json(req, { error: "INVALID_TOKEN" }, { status: 403 });
  const booking = await prisma.booking.findUnique({ where: { code } });
  if (!booking || booking.status !== "COMPLETED") return json(req, { error: "NOT_FOUND" }, { status: 404 });
  try {
    const review = await prisma.review.create({ data: { bookingId: booking.id, rating, comment: comment || null } });
    return json(req, { review: { rating: review.rating, comment: review.comment } }, { status: 201 });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return json(req, { error: "ALREADY_REVIEWED" }, { status: 409 });
    throw e;
  }
}
