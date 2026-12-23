import { normalizeCode, normalizePhone } from "./client-format";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { getSettings } from "./settings";
import { nowInSpa, spaDateTime, toHHMM, toMin } from "./time";
import { checkSlot, pickStaff, type SlotReason } from "./scheduling/engine";
import { loadDay } from "./scheduling/load";
import { depositFor } from "./payments/policy";
import { AddonError, MAX_ADDONS, resolveAddons } from "./addons";
import { paymentProvider } from "./payments/provider";
import { PackageError, assertPackageUsable, consumeSessionForBooking } from "./packages";
import { onBookingCancelled, onBookingCompleted, onBookingConfirmed, onBookingCreated, onBookingRescheduled } from "./zns/events";

export const phoneSchema = z.string().trim().regex(/^0\d{9}$/, "phone");

export const createBookingSchema = z.object({
  serviceId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  customerName: z.string().trim().min(2).max(80),
  phone: phoneSchema,
  email: z.string().trim().email().optional().or(z.literal("")),
  note: z.string().trim().max(500).optional().or(z.literal("")),
  locale: z.enum(["vi", "en"]).default("vi"),
  source: z.enum(["WEB", "MINIAPP", "ADMIN"]).default("WEB"),
  zaloUserId: z.string().optional(),
  /** Chosen therapist; omitted = anyone. */
  staffId: z.string().min(1).optional().or(z.literal("").transform(() => undefined)),
  /** Add-on services for the main service (ServiceAddon rules), done by the same therapist. */
  addonIds: z.array(z.string().min(1)).max(MAX_ADDONS).optional(),
  /** Treatment course that pays for this visit (admin, or a signed-in Mini App user). */
  customerPackageId: z.string().min(1).optional().or(z.literal("").transform(() => undefined)),
});
export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export const rescheduleSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  staffId: z.string().min(1).optional(),
});

/** Includes needed by publicBooking and ZNS. */
export const bookingInclude = { service: true, staff: true, addons: true, customerPackage: { select: { id: true, nameVi: true, nameEn: true, totalSessions: true } } } as const;

/** Customer self-service reschedules per booking. */
export const MAX_RESCHEDULES = 2;

export type BookingErrorCode =
  | "SLOT_TAKEN" | "SERVICE_NOT_FOUND" | "DAY_OFF" | "PAST" | "TOO_FAR" | "TOO_LATE"
  | "NOT_FOUND" | "INVALID_STATE" | "RESCHEDULE_LIMIT" | "BLOCKED" | "ADDON_INVALID"
  /** Course cannot pay for this visit: not this customer's / service's (INVALID), or expired / no sessions left (EMPTY). */
  | "PACKAGE_INVALID" | "PACKAGE_EMPTY"
  /** Admin-only detail behind SLOT_TAKEN (public APIs keep SLOT_TAKEN). */
  | "OUTSIDE_HOURS" | "BREAK" | "STAFF_BUSY" | "FULL";

export class BookingError extends Error {
  constructor(public code: BookingErrorCode, message?: string) {
    super(message ?? code);
  }
}

/** HTTP status for each business error (public and admin APIs). */
export const BOOKING_ERROR_STATUS: Record<BookingErrorCode, number> = {
  SLOT_TAKEN: 409, DAY_OFF: 409, PAST: 409, TOO_FAR: 409, TOO_LATE: 409, INVALID_STATE: 409, RESCHEDULE_LIMIT: 409,
  OUTSIDE_HOURS: 409, BREAK: 409, STAFF_BUSY: 409, FULL: 409, PACKAGE_EMPTY: 409,
  BLOCKED: 403,
  ADDON_INVALID: 422, PACKAGE_INVALID: 422,
  SERVICE_NOT_FOUND: 404, NOT_FOUND: 404,
};

/** `detailed`: admin callers get why the slot is refused; public callers only SLOT_TAKEN. */
function errorFor(reason: SlotReason | undefined, detailed = false): BookingError {
  switch (reason) {
    case "DAY_OFF":
    case "CLOSED": return new BookingError("DAY_OFF");
    case "PAST": return new BookingError("PAST");
    case "TOO_FAR": return new BookingError("TOO_FAR");
  }
  if (detailed) {
    switch (reason) {
      case "OUT_OF_HOURS": return new BookingError("OUTSIDE_HOURS");
      case "BREAK": return new BookingError("BREAK");
      case "NO_STAFF": return new BookingError("STAFF_BUSY");
      case "FULL": return new BookingError("FULL");
    }
  }
  return new BookingError("SLOT_TAKEN");
}

function packageError(e: unknown): never {
  if (e instanceof PackageError) throw new BookingError(e.reason === "NO_SESSIONS" || e.reason === "EXPIRED" ? "PACKAGE_EMPTY" : "PACKAGE_INVALID", e.reason);
  throw e;
}

/** SPA- + 6 chars from a 32-letter alphabet (~1 billion codes), from a CSPRNG: the code alone opens the success page. */
function genCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  let s = "";
  for (const b of bytes) s += chars[b % chars.length];
  return `SPA-${s}`;
}

/**
 * D1 has no interactive transactions: check, write, then re-check with our own row
 * excluded and undo the write if a concurrent request took the last place. D1
 * serialises writes, so the post-write check is authoritative.
 */
export async function stillFits(b: { id: string; date: string; serviceId: string; startTime: string; staffId: string | null; addonMin: number }) {
  const day = await loadDay(b.date, b.serviceId, { excludeBookingId: b.id, ignoreLead: true, staffId: b.staffId, extraMin: b.addonMin });
  return !!day && checkSlot(day.input, b.startTime).ok;
}

/** Therapist for a checked slot: the requested one, else the preferred one if free, else the least busy. */
function assignStaff(staffTracked: boolean, free: string[], dayBookings: { staffId?: string | null }[], requested?: string | null, preferred?: string | null) {
  if (!staffTracked) return null;
  if (requested) return requested;
  if (preferred && free.includes(preferred)) return preferred;
  return pickStaff(free, dayBookings as { id: string; startTime: string; endTime: string; staffId?: string | null }[]);
}

/** Find or create the customer behind a phone number, refreshing name/email/Zalo id. */
async function upsertCustomer(input: CreateBookingInput) {
  const data = {
    name: input.customerName,
    ...(input.email ? { email: input.email } : {}),
    ...(input.zaloUserId ? { zaloUserId: input.zaloUserId } : {}),
  };
  return prisma.customer.upsert({ where: { phone: input.phone }, update: data, create: { phone: input.phone, ...data } });
}

/** Customer crossed the no-show threshold (0 = feature off). */
export function overNoShowLimit(customer: { noShowCount: number } | null, threshold: number) {
  return !!customer && threshold > 0 && customer.noShowCount >= threshold;
}

export async function createBooking(input: CreateBookingInput, opts: { skipLeadCheck?: boolean; /** Phone number Zalo verified for the signed-in Mini App user. */ verifiedPhone?: string | null } = {}) {
  let extra;
  try { extra = await resolveAddons(input.serviceId, input.addonIds); }
  catch (e) { if (e instanceof AddonError) throw new BookingError("ADDON_INVALID"); throw e; }
  const day = await loadDay(input.date, input.serviceId, { ignoreLead: opts.skipLeadCheck, staffId: input.staffId, extraMin: extra.min });
  if (!day || day.service.isAddon) throw new BookingError("SERVICE_NOT_FOUND");
  const { settings, service } = day;
  const check = checkSlot(day.input, input.startTime);
  if (!check.ok) throw errorFor(check.reason, input.source === "ADMIN");

  // Online bookings only: manual block refuses; crossing the no-show limit refuses,
  // or requires a deposit when deposits are switched on and a gateway is configured.
  const existing = await prisma.customer.findUnique({ where: { phone: input.phone } });
  const online = input.source !== "ADMIN";
  // A course pays for the visit. Online, only a Mini App user whose Zalo-verified phone is
  // the booking's phone may spend one: a typed phone number proves nothing, so the website
  // (and a Mini App user who typed the number) books as usual and staff attach the course.
  const signedIn = input.source === "MINIAPP" && !!input.zaloUserId;
  if (signedIn && input.customerPackageId && opts.verifiedPhone !== input.phone) throw new BookingError("PACKAGE_INVALID", "PHONE_NOT_VERIFIED");
  const customerPackageId = input.source === "ADMIN" || signedIn ? input.customerPackageId : undefined;
  const packageVisit = { serviceId: service.id, phone: input.phone, date: input.date };
  if (customerPackageId) await assertPackageUsable(customerPackageId, packageVisit).catch(packageError);
  const prepaid = !!customerPackageId;
  const canTakeDeposit = settings.depositMode !== "NONE" && paymentProvider().configured();
  const overLimit = overNoShowLimit(existing, settings.noShowBlockThreshold);
  // Prepaid visits need no deposit, and a past no-show does not lock a customer out of sessions they own.
  if (online && (existing?.blocked || (overLimit && !canTakeDeposit && !prepaid))) throw new BookingError("BLOCKED");
  const depositAmount = online && canTakeDeposit && !prepaid ? depositFor(settings, service.price + extra.price, existing, overLimit) : 0;
  if (online && overLimit && depositAmount === 0 && !prepaid) throw new BookingError("BLOCKED");
  const customer = await upsertCustomer(input);

  const endTime = toHHMM(toMin(input.startTime) + service.durationMin + extra.min);
  const staffId = assignStaff(day.input.staff.length > 0, check.staffIds, day.input.bookings, input.staffId);
  const status = depositAmount > 0 ? "PENDING" : input.source === "ADMIN" || settings.autoConfirm ? "CONFIRMED" : "PENDING";
  const holdMin = depositAmount > 0 ? settings.depositExpireMin : status === "PENDING" ? settings.pendingExpireMin : 0;
  let expiresAt: Date | null = null;
  if (holdMin > 0) {
    const hold = Date.now() + holdMin * 60_000;
    expiresAt = new Date(Math.min(hold, spaDateTime(input.date, input.startTime).getTime()));
  }

  let created;
  for (let attempt = 0; attempt < 5 && !created; attempt++) {
    try {
      created = await prisma.booking.create({
        data: {
          code: genCode(),
          serviceId: service.id,
          date: input.date,
          startTime: input.startTime,
          endTime,
          customerName: input.customerName,
          phone: input.phone,
          email: input.email || null,
          note: input.note || null,
          locale: input.locale,
          source: input.source,
          zaloUserId: input.zaloUserId ?? null,
          staffId,
          resourceTypeId: service.resourceTypeId,
          customerId: customer.id,
          customerPackageId: customerPackageId ?? null,
          status,
          expiresAt,
          depositAmount,
          paymentStatus: depositAmount > 0 ? "PENDING" : "NONE",
          addonMin: extra.min,
          addonPrice: extra.price,
          ...(extra.addons.length ? { addons: { create: extra.addons.map(({ id, ...a }) => ({ ...a, serviceId: id })) } } : {}),
        },
        include: bookingInclude,
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002" && attempt < 4) continue;
      throw e;
    }
  }
  if (!created) throw new Error("code collision");
  if (!(await stillFits(created))) {
    await prisma.booking.delete({ where: { id: created.id } });
    throw new BookingError("SLOT_TAKEN");
  }
  // Same check-write-recheck for the course: two bookings must not share its last session.
  if (customerPackageId) {
    try { await assertPackageUsable(customerPackageId, packageVisit, created.id); }
    catch (e) { await prisma.booking.delete({ where: { id: created.id } }); packageError(e); }
  }
  // Deposit bookings are announced once paid (CONFIRM), not at creation.
  if (status === "CONFIRMED") await onBookingConfirmed(created);
  else if (depositAmount === 0) await onBookingCreated(created);
  return created;
}

export type BookingStatus = "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";

const TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["COMPLETED", "NO_SHOW", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

export async function changeStatus(id: string, next: BookingStatus, opts: { cancelReason?: string; notify?: boolean } = {}) {
  const booking = await prisma.booking.findUnique({ where: { id }, include: bookingInclude });
  if (!booking) throw new BookingError("NOT_FOUND");
  if (!TRANSITIONS[booking.status as BookingStatus].includes(next)) throw new BookingError("INVALID_STATE", `${booking.status} → ${next}`);
  const updated = await prisma.booking.update({
    where: { id },
    data: {
      status: next,
      // Confirmed bookings hold their slot for good.
      ...(next === "CONFIRMED" ? { expiresAt: null } : {}),
      ...(next === "CANCELLED" ? { cancelReason: opts.cancelReason ?? "ADMIN" } : {}),
      // Paid deposit: refund when cancelled in time (or by the spa), keep it on a no-show.
      ...(booking.paymentStatus === "PAID" && next === "CANCELLED" ? { paymentStatus: "REFUND_PENDING" } : {}),
      ...(booking.paymentStatus === "PAID" && next === "NO_SHOW" ? { paymentStatus: "FORFEITED" } : {}),
      ...(booking.paymentStatus === "PENDING" && next === "CANCELLED" ? { paymentStatus: "NONE" } : {}),
    },
    include: bookingInclude,
  });
  if (updated.customerId) {
    // A course visit was paid for when the course was sold: only its add-ons are new spending.
    if (next === "COMPLETED") await prisma.customer.update({ where: { id: updated.customerId }, data: { visitCount: { increment: 1 }, totalSpent: { increment: (updated.customerPackageId ? 0 : updated.service.price) + updated.addonPrice } } });
    if (next === "NO_SHOW") await prisma.customer.update({ where: { id: updated.customerId }, data: { noShowCount: { increment: 1 } } });
  }
  if (next === "COMPLETED") await consumeSessionForBooking(updated);
  if (next === "NO_SHOW" && updated.customerPackageId && (await getSettings()).packageNoShowUsesSession) await consumeSessionForBooking(updated, "NO_SHOW");
  if (opts.notify !== false) {
    if (next === "CONFIRMED") await onBookingConfirmed(updated);
    if (next === "CANCELLED") await onBookingCancelled(updated);
    if (next === "COMPLETED") await onBookingCompleted(updated);
  }
  return updated;
}

/** Admin settles a deposit after a cancellation: refunded to the customer, or kept. */
export async function settleDeposit(id: string, next: "REFUNDED" | "FORFEITED") {
  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) throw new BookingError("NOT_FOUND");
  if (booking.paymentStatus !== "REFUND_PENDING") throw new BookingError("INVALID_STATE", `${booking.paymentStatus} → ${next}`);
  return prisma.booking.update({ where: { id }, data: { paymentStatus: next }, include: bookingInclude });
}

/** Admin: pay an open booking from a course (same customer and service), or take it off the course (null). */
export async function setBookingPackage(id: string, customerPackageId: string | null) {
  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) throw new BookingError("NOT_FOUND");
  if (booking.status !== "PENDING" && booking.status !== "CONFIRMED") throw new BookingError("INVALID_STATE");
  if (customerPackageId) await assertPackageUsable(customerPackageId, { serviceId: booking.serviceId, phone: booking.phone, date: booking.date }, id).catch(packageError);
  return prisma.booking.update({ where: { id }, data: { customerPackageId }, include: bookingInclude });
}

/** Customers type codes without the prefix and phones as +84…/84…/with spaces: accept all of them. */
export function normalizeLookup(code: string, phone: string) {
  return { code: normalizeCode(code), phone: normalizePhone(phone) };
}

export async function lookupBooking(code: string, phone: string) {
  const n = normalizeLookup(code, phone);
  return prisma.booking.findFirst({ where: { code: n.code, phone: n.phone }, include: bookingInclude });
}

async function assertBeforeCutoff(date: string, startTime: string) {
  const settings = await getSettings();
  const startsAt = spaDateTime(date, startTime).getTime();
  if (startsAt - Date.now() < settings.cancelLeadMin * 60_000) throw new BookingError("TOO_LATE");
}

/** Customer self-cancel: must be before cancelLeadMin ahead of start. */
export async function customerCancel(code: string, phone: string) {
  const booking = await lookupBooking(code, phone);
  if (!booking) throw new BookingError("NOT_FOUND");
  await assertBeforeCutoff(booking.date, booking.startTime);
  return changeStatus(booking.id, "CANCELLED", { cancelReason: "CUSTOMER" });
}

/**
 * Move a booking to another date/time. Customers: same cutoff as cancelling and at most
 * MAX_RESCHEDULES times. Admin: no cutoff, lead time or limit.
 */
export async function rescheduleBooking(id: string, to: { date: string; startTime: string; staffId?: string }, opts: { admin?: boolean } = {}) {
  const booking = await prisma.booking.findUnique({ where: { id }, include: bookingInclude });
  if (!booking) throw new BookingError("NOT_FOUND");
  if (booking.status !== "PENDING" && booking.status !== "CONFIRMED") throw new BookingError("INVALID_STATE");
  if (!opts.admin) {
    await assertBeforeCutoff(booking.date, booking.startTime);
    if (booking.rescheduleCount >= MAX_RESCHEDULES) throw new BookingError("RESCHEDULE_LIMIT");
  }

  // Admins may pick any therapist. Customers may only insist on keeping their current one
  // (the "same therapist" toggle); otherwise the current one is preferred when free.
  const requested = opts.admin ? to.staffId : to.staffId && to.staffId === booking.staffId ? to.staffId : undefined;
  const day = await loadDay(to.date, booking.serviceId, { excludeBookingId: id, ignoreLead: opts.admin, staffId: requested, extraMin: booking.addonMin });
  if (!day) throw new BookingError("SERVICE_NOT_FOUND");
  // The course must still be valid on the new date.
  if (booking.customerPackageId) await assertPackageUsable(booking.customerPackageId, { serviceId: booking.serviceId, phone: booking.phone, date: to.date }, id).catch(packageError);
  const check = checkSlot(day.input, to.startTime);
  if (!check.ok) throw errorFor(check.reason, opts.admin);
  const staffId = assignStaff(day.input.staff.length > 0, check.staffIds, day.input.bookings, requested, booking.staffId);

  const previous = { date: booking.date, startTime: booking.startTime, endTime: booking.endTime, staffId: booking.staffId, rescheduleCount: booking.rescheduleCount, reminderSentAt: booking.reminderSentAt };
  const updated = await prisma.booking.update({
    where: { id },
    data: {
      date: to.date,
      startTime: to.startTime,
      endTime: toHHMM(toMin(to.startTime) + booking.service.durationMin + booking.addonMin),
      staffId,
      rescheduleCount: opts.admin ? booking.rescheduleCount : booking.rescheduleCount + 1,
      reminderSentAt: null,
    },
    include: bookingInclude,
  });
  if (!(await stillFits(updated))) {
    await prisma.booking.update({ where: { id }, data: previous });
    throw new BookingError("SLOT_TAKEN");
  }
  await onBookingRescheduled(updated);
  return updated;
}

export async function customerReschedule(code: string, phone: string, to: { date: string; startTime: string; staffId?: string }) {
  const booking = await lookupBooking(code, phone);
  if (!booking) throw new BookingError("NOT_FOUND");
  return rescheduleBooking(booking.id, { date: to.date, startTime: to.startTime, staffId: to.staffId });
}

/**
 * Cancel PENDING bookings whose hold expired (customer is told) and PENDING bookings
 * nobody confirmed before they started (silently).
 */
export async function expirePending(now = new Date()) {
  const { date: today, minutes } = nowInSpa(now);
  const nowHHMM = toHHMM(minutes);
  const stale = await prisma.booking.findMany({
    where: {
      status: "PENDING",
      OR: [{ expiresAt: { lte: now } }, { date: { lt: today } }, { date: today, startTime: { lte: nowHHMM } }],
    },
    select: { id: true, expiresAt: true, paymentStatus: true },
  });
  for (const b of stale) {
    // Tell customers whose confirmation hold lapsed; an unpaid deposit hold was never announced.
    const held = !!b.expiresAt && b.expiresAt <= now && b.paymentStatus !== "PENDING";
    try {
      await changeStatus(b.id, "CANCELLED", { cancelReason: "EXPIRED", notify: held });
    } catch (e) {
      if (!(e instanceof BookingError)) throw e; // confirmed meanwhile
    }
  }
  return { expired: stale.length };
}
