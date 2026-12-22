// Mini App self-service profile: the Customer row linked to a Zalo user.
import { z } from "zod";
import { prisma } from "./prisma";
import { phoneSchema } from "./booking";
import { normalizePhone } from "./client-format";

export type ZaloProfile = { zaloUserId: string; name: string; phone?: string; email: string | null; birthday: string | null; gender: string | null };

const today = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
const blankToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.preprocess((v) => (typeof v === "string" ? normalizePhone(v) : v), phoneSchema),
  email: z.preprocess(blankToNull, z.string().trim().email().max(120).nullable()).optional(),
  birthday: z.preprocess(blankToNull, z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => d >= "1900-01-01" && d <= today(), "birthday").nullable()).optional(),
  gender: z.preprocess(blankToNull, z.enum(["FEMALE", "MALE", "OTHER"]).nullable()).optional(),
});

type CustomerRow = { name: string; phone: string; email: string | null; birthday: string | null; gender: string | null };
const toProfile = (zaloUserId: string, c: CustomerRow): ZaloProfile => ({ zaloUserId, name: c.name, phone: c.phone, email: c.email, birthday: c.birthday, gender: c.gender });

export const findLinkedCustomer = (zaloUserId: string) =>
  prisma.customer.findFirst({ where: { zaloUserId }, orderBy: { updatedAt: "desc" } });

/** Profile from the linked customer, else from the latest booking, else null. */
export async function getZaloProfile(zaloUserId: string): Promise<ZaloProfile | null> {
  const c = await findLinkedCustomer(zaloUserId);
  if (c) return toProfile(zaloUserId, c);
  const last = await prisma.booking.findFirst({ where: { zaloUserId }, orderBy: { createdAt: "desc" } });
  return last ? { zaloUserId, name: last.customerName, phone: last.phone, email: null, birthday: null, gender: null } : null;
}

export class ProfileError extends Error {}

/**
 * Save the profile. A phone that belongs to another Zalo user, or (when this user already
 * has a customer row) to a different customer, is refused: merging histories is a staff job.
 * A first save with a phone already on file (e.g. booked on the website) links that customer.
 */
export async function saveZaloProfile(zaloUserId: string, input: z.infer<typeof profileSchema>): Promise<ZaloProfile> {
  const [mine, byPhone] = await Promise.all([findLinkedCustomer(zaloUserId), prisma.customer.findUnique({ where: { phone: input.phone } })]);
  const data = { name: input.name, email: input.email ?? null, birthday: input.birthday ?? null, gender: input.gender ?? null, zaloUserId };
  if (byPhone && byPhone.id !== mine?.id && (mine || (byPhone.zaloUserId && byPhone.zaloUserId !== zaloUserId))) throw new ProfileError("PHONE_TAKEN");
  const target = mine ?? byPhone;
  const saved = target
    ? await prisma.customer.update({ where: { id: target.id }, data: { ...data, phone: input.phone } })
    : await prisma.customer.create({ data: { ...data, phone: input.phone } });
  return toProfile(zaloUserId, saved);
}
