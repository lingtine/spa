// Treatment courses ("liệu trình"): prepaid sessions of one service.
// A session is *used* by a PackageSession row (completed booking, or deducted by hand)
// and *booked* while an open booking points at the course.
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { nowInSpa, formatVND } from "./time";
import { addDaysISO } from "./scheduling/engine";
import { ACTIVE_STATUSES } from "./scheduling/load";
import { getSettings } from "./settings";
import { normalizePhone } from "./client-format";
import { sendZns } from "./zns/client";
import { templateIdFor, toZaloPhone } from "./zns/templates";

// ---------------------------------------------------------------- pure rules

export type PackageState = "ACTIVE" | "USED_UP" | "EXPIRED" | "CANCELLED";

export type PackageUsage = {
  used: number;
  /** Open bookings that will take a session when completed. */
  booked: number;
  /** Not used yet (booked ones included). */
  remaining: number;
  /** Can still be booked or deducted. */
  available: number;
  state: PackageState;
};

/** `today` is the spa-local date; a course is usable through its expiresOn day. */
export function packageUsage(p: { totalSessions: number; expiresOn: string | null; cancelledAt: Date | string | null }, used: number, booked: number, today: string): PackageUsage {
  const remaining = Math.max(0, p.totalSessions - used);
  const state: PackageState = p.cancelledAt ? "CANCELLED" : remaining === 0 ? "USED_UP" : p.expiresOn && p.expiresOn < today ? "EXPIRED" : "ACTIVE";
  return { used, booked, remaining, available: state === "ACTIVE" ? Math.max(0, remaining - booked) : 0, state };
}

/** Last usable date for a course bought on `purchasedOn` (0 days = never expires). */
export function expiryFor(purchasedOn: string, validDays: number): string | null {
  return validDays > 0 ? addDaysISO(purchasedOn, validDays) : null;
}

export type PackageRefusal = "NOT_FOUND" | "WRONG_CUSTOMER" | "WRONG_SERVICE" | "CANCELLED" | "EXPIRED" | "NO_SESSIONS";

/**
 * Why a course cannot pay for a visit on `date`, or null when it can. `booked` must not
 * count the booking being checked.
 */
export function refusalFor(
  p: { totalSessions: number; expiresOn: string | null; cancelledAt: Date | string | null; serviceId: string; customerPhone: string },
  used: number,
  booked: number,
  visit: { serviceId: string; phone: string; date: string },
): PackageRefusal | null {
  // The course belongs to a phone number. Who may book under that number is the caller's
  // business (staff, or a Mini App user whose number Zalo verified).
  if (p.customerPhone !== visit.phone) return "WRONG_CUSTOMER";
  if (p.serviceId !== visit.serviceId) return "WRONG_SERVICE";
  if (p.cancelledAt) return "CANCELLED";
  if (p.expiresOn && p.expiresOn < visit.date) return "EXPIRED";
  if (p.totalSessions - used - booked <= 0) return "NO_SESSIONS";
  return null;
}

/**
 * Reminder rule: sessions left, nothing booked, quiet for `remindDays` since the last
 * session (or the purchase), and not yet reminded in this quiet period.
 */
export function dueForReminder(
  p: { createdAt: Date; remindedAt: Date | null; lastSessionAt: Date | null },
  usage: PackageUsage,
  remindDays: number,
  now: Date,
): boolean {
  if (remindDays <= 0 || usage.state !== "ACTIVE" || usage.booked > 0 || usage.available <= 0) return false;
  const lastActivity = p.lastSessionAt && p.lastSessionAt > p.createdAt ? p.lastSessionAt : p.createdAt;
  if (now.getTime() - lastActivity.getTime() < remindDays * 86_400_000) return false;
  return !p.remindedAt || p.remindedAt < lastActivity;
}

// ---------------------------------------------------------------- schemas

export const packageSchema = z.object({
  nameVi: z.string().trim().min(1).max(120),
  nameEn: z.string().trim().max(120).default(""),
  serviceId: z.string().min(1),
  sessions: z.coerce.number().int().min(1).max(200),
  price: z.coerce.number().int().min(0).max(1_000_000_000),
  validDays: z.coerce.number().int().min(0).max(3650).default(0),
  active: z.boolean().default(true),
  sortOrder: z.coerce.number().int().default(0),
});

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const blankToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);

export const sellPackageSchema = z.object({
  packageId: z.string().min(1),
  phone: z.preprocess((v) => (typeof v === "string" ? normalizePhone(v) : v), z.string().regex(/^0\d{9}$/, "phone")),
  customerName: z.string().trim().min(2).max(80),
  /** Amount actually paid; omitted = the list price. */
  price: z.coerce.number().int().min(0).max(1_000_000_000).optional(),
  /** Sessions already taken before the course was entered here (moving from paper). */
  usedSessions: z.coerce.number().int().min(0).max(200).optional(),
  expiresOn: z.preprocess(blankToNull, isoDate.nullable()).optional(),
  note: z.preprocess(blankToNull, z.string().trim().max(500).nullable()).optional(),
});

export const updateCustomerPackageSchema = z.object({
  expiresOn: z.preprocess(blankToNull, isoDate.nullable()).optional(),
  note: z.preprocess(blankToNull, z.string().trim().max(500).nullable()).optional(),
  /** true = cancel the course (remaining sessions void), false = restore it. */
  cancelled: z.boolean().optional(),
});

export const sessionSchema = z.object({ note: z.preprocess(blankToNull, z.string().trim().max(200).nullable()).optional() });

// ---------------------------------------------------------------- reads

export class PackageError extends Error {
  constructor(public reason: PackageRefusal | "HAS_OPEN_BOOKINGS" | "INACTIVE") { super(reason); }
}

const usageInclude = {
  _count: { select: { sessions: true } },
  bookings: { where: { status: { in: ACTIVE_STATUSES } }, select: { id: true } },
} satisfies Prisma.CustomerPackageInclude;

type UsageRow = { totalSessions: number; expiresOn: string | null; cancelledAt: Date | null; _count: { sessions: number }; bookings: { id: string }[] };

/** Row + derived counts, without the raw include fields. */
export function withUsage<T extends UsageRow>(row: T, today = nowInSpa().date) {
  const { _count, bookings, ...rest } = row;
  return { ...rest, ...packageUsage(row, _count.sessions, bookings.length, today) };
}

export async function listCustomerPackages(where: Prisma.CustomerPackageWhereInput, opts: { skip?: number; take?: number } = {}) {
  const rows = await prisma.customerPackage.findMany({
    where,
    include: { ...usageInclude, service: { select: { id: true, slug: true, nameVi: true, nameEn: true, price: true, durationMin: true } }, customer: { select: { id: true, name: true, phone: true } } },
    orderBy: { createdAt: "desc" },
    ...opts,
  });
  return rows.map((r) => withUsage(r));
}

export async function getCustomerPackage(id: string) {
  const row = await prisma.customerPackage.findUnique({
    where: { id },
    include: {
      ...usageInclude,
      service: { select: { id: true, slug: true, nameVi: true, nameEn: true, price: true, durationMin: true } },
      customer: { select: { id: true, name: true, phone: true } },
      sessions: { orderBy: { createdAt: "desc" }, include: { booking: { select: { code: true, date: true, startTime: true, status: true } } } },
    },
  });
  return row ? withUsage(row) : null;
}

/** What customers see (Mini App, lookup): no price paid, no staff notes. */
export function publicPackage(p: { id: string; nameVi: string; nameEn: string; serviceId: string; totalSessions: number; expiresOn: string | null; createdAt: Date; service: { slug: string; nameVi: string; nameEn: string; durationMin: number } } & PackageUsage) {
  return {
    id: p.id, nameVi: p.nameVi, nameEn: p.nameEn, serviceId: p.serviceId,
    service: { slug: p.service.slug, nameVi: p.service.nameVi, nameEn: p.service.nameEn, durationMin: p.service.durationMin },
    totalSessions: p.totalSessions, used: p.used, booked: p.booked, remaining: p.remaining, available: p.available,
    expiresOn: p.expiresOn, state: p.state, purchasedAt: p.createdAt,
  };
}

// ---------------------------------------------------------------- writes

/**
 * Check that a course can pay for a visit. Throws PackageError.
 * `excludeBookingId`: the booking itself, when it is already linked (reschedule, post-write check).
 */
export async function assertPackageUsable(id: string, visit: { serviceId: string; phone: string; date: string }, excludeBookingId?: string) {
  const p = await prisma.customerPackage.findUnique({ where: { id }, include: { ...usageInclude, customer: { select: { phone: true } } } });
  if (!p) throw new PackageError("NOT_FOUND");
  const booked = p.bookings.filter((b) => b.id !== excludeBookingId).length;
  const refusal = refusalFor({ ...p, customerPhone: p.customer.phone }, p._count.sessions, booked, visit);
  if (refusal) throw new PackageError(refusal);
  return p;
}

/** Sell a course at the counter: finds or creates the customer by phone and adds the price to what they spent. */
export async function sellPackage(input: z.infer<typeof sellPackageSchema>) {
  const pkg = await prisma.package.findUnique({ where: { id: input.packageId } });
  if (!pkg) throw new PackageError("NOT_FOUND");
  if (!pkg.active) throw new PackageError("INACTIVE");
  const price = input.price ?? pkg.price;
  const already = Math.min(input.usedSessions ?? 0, pkg.sessions);
  const customer = await prisma.customer.upsert({
    where: { phone: input.phone },
    update: { name: input.customerName, totalSpent: { increment: price } },
    create: { phone: input.phone, name: input.customerName, totalSpent: price },
  });
  const created = await prisma.customerPackage.create({
    data: {
      customerId: customer.id,
      packageId: pkg.id,
      serviceId: pkg.serviceId,
      nameVi: pkg.nameVi,
      nameEn: pkg.nameEn || pkg.nameVi,
      totalSessions: pkg.sessions,
      price,
      expiresOn: input.expiresOn !== undefined ? input.expiresOn : expiryFor(nowInSpa().date, pkg.validDays),
      note: input.note ?? null,
      ...(already ? { sessions: { create: Array.from({ length: already }, () => ({ note: "OPENING" })) } } : {}),
    },
  });
  return (await getCustomerPackage(created.id))!;
}

export async function updateCustomerPackage(id: string, input: z.infer<typeof updateCustomerPackageSchema>) {
  const p = await prisma.customerPackage.findUnique({ where: { id }, include: usageInclude });
  if (!p) throw new PackageError("NOT_FOUND");
  const cancelling = input.cancelled === true && !p.cancelledAt;
  const restoring = input.cancelled === false && !!p.cancelledAt;
  // Booked visits would silently turn into paid ones: staff must move or cancel them first.
  if (cancelling && p.bookings.length > 0) throw new PackageError("HAS_OPEN_BOOKINGS");
  await prisma.customerPackage.update({
    where: { id },
    data: {
      ...(input.expiresOn !== undefined ? { expiresOn: input.expiresOn } : {}),
      ...(input.note !== undefined ? { note: input.note } : {}),
      ...(cancelling ? { cancelledAt: new Date() } : restoring ? { cancelledAt: null } : {}),
    },
  });
  // A cancelled course is refunded: take it out of what the customer spent (and back in when restored).
  if (cancelling || restoring) {
    const c = await prisma.customer.findUnique({ where: { id: p.customerId }, select: { totalSpent: true } });
    if (c) await prisma.customer.update({ where: { id: p.customerId }, data: { totalSpent: Math.max(0, c.totalSpent + (restoring ? p.price : -p.price)) } });
  }
  return (await getCustomerPackage(id))!;
}

/** Deduct one session by hand (walk-in visit without a booking). */
export async function deductSession(id: string, note?: string | null) {
  const p = await prisma.customerPackage.findUnique({ where: { id }, include: usageInclude });
  if (!p) throw new PackageError("NOT_FOUND");
  const u = packageUsage(p, p._count.sessions, p.bookings.length, nowInSpa().date);
  if (u.state === "CANCELLED") throw new PackageError("CANCELLED");
  if (u.state === "EXPIRED") throw new PackageError("EXPIRED");
  if (u.available <= 0) throw new PackageError("NO_SESSIONS");
  await prisma.packageSession.create({ data: { customerPackageId: id, note: note ?? null } });
  return (await getCustomerPackage(id))!;
}

/** Undo a session: hand-deducted ones, or one taken by a booking (e.g. completed by mistake). */
export async function restoreSession(sessionId: string) {
  const s = await prisma.packageSession.findUnique({ where: { id: sessionId } });
  if (!s) throw new PackageError("NOT_FOUND");
  await prisma.packageSession.delete({ where: { id: sessionId } });
  return (await getCustomerPackage(s.customerPackageId))!;
}

/** A booking on a course took its session (completed, or a no-show when the spa charges those). Idempotent. */
export async function consumeSessionForBooking(booking: { id: string; customerPackageId: string | null }, note?: string) {
  if (!booking.customerPackageId) return;
  try {
    await prisma.packageSession.create({ data: { customerPackageId: booking.customerPackageId, bookingId: booking.id, note: note ?? null } });
  } catch (e) {
    if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
  }
}

// ---------------------------------------------------------------- reminders

/** ZNS is only sent in the daytime (spa time), whenever the cron happens to run. */
const QUIET_BEFORE_MIN = 9 * 60;
const QUIET_FROM_MIN = 20 * 60;

/**
 * "You still have sessions left": one ZNS per quiet period to customers with an active
 * course, sessions left and no upcoming visit. Off when Setting.packageRemindDays = 0.
 */
export async function sendPackageReminders(now = new Date()) {
  const settings = await getSettings();
  const { date: today, minutes } = nowInSpa(now);
  if (settings.packageRemindDays <= 0 || minutes < QUIET_BEFORE_MIN || minutes >= QUIET_FROM_MIN) return { packageReminders: 0 };
  const rows = await prisma.customerPackage.findMany({
    where: { cancelledAt: null, OR: [{ expiresOn: null }, { expiresOn: { gte: today } }], customer: { blocked: false } },
    include: { ...usageInclude, customer: true, service: { select: { slug: true } }, sessions: { orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } } },
  });
  let sent = 0;
  for (const p of rows) {
    const usage = packageUsage(p, p._count.sessions, p.bookings.length, today);
    if (!dueForReminder({ createdAt: p.createdAt, remindedAt: p.remindedAt, lastSessionAt: p.sessions[0]?.createdAt ?? null }, usage, settings.packageRemindDays, now)) continue;
    // Mark first: a crash after sending must not send twice.
    await prisma.customerPackage.update({ where: { id: p.id }, data: { remindedAt: now } });
    const base = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
    await sendZns({
      customerId: p.customerId,
      trackingId: p.id,
      type: "PACKAGE_REMIND",
      phone: toZaloPhone(p.customer.phone),
      templateId: templateIdFor("PACKAGE_REMIND"),
      templateData: {
        customer_name: p.customer.name,
        package_name: p.nameVi,
        remaining_sessions: String(usage.available),
        total_sessions: String(p.totalSessions),
        expiry_date: p.expiresOn ? p.expiresOn.split("-").reverse().join("/") : "Không giới hạn",
        package_price: formatVND(p.price),
        booking_url: `${base}/vi/booking?service=${p.service.slug}`,
        spa_name: settings.spaName,
        hotline: settings.hotline,
      },
    });
    sent++;
  }
  return { packageReminders: sent };
}
