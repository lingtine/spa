import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { getSettings } from "./settings";
import { isSlotFree } from "./availability";
import { nowInSpa, spaDateTime, toHHMM, toMin } from "./time";
import { onBookingCancelled, onBookingConfirmed } from "./zns/events";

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
});
export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export class BookingError extends Error {
  constructor(public code: "SLOT_TAKEN" | "SERVICE_NOT_FOUND" | "DAY_OFF" | "PAST" | "TOO_LATE" | "NOT_FOUND" | "INVALID_STATE", message?: string) {
    super(message ?? code);
  }
}

function genCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `SPA-${s}`;
}

export async function createBooking(input: CreateBookingInput, opts: { skipLeadCheck?: boolean } = {}) {
  const [settings, service, dayOff] = await Promise.all([
    getSettings(),
    prisma.service.findUnique({ where: { id: input.serviceId } }),
    prisma.dayOff.findUnique({ where: { date: input.date } }),
  ]);
  if (!service || !service.active) throw new BookingError("SERVICE_NOT_FOUND");
  if (dayOff) throw new BookingError("DAY_OFF");

  const startMin = toMin(input.startTime);
  const endMin = startMin + service.durationMin;
  if (startMin < toMin(settings.openTime) || endMin > toMin(settings.closeTime)) throw new BookingError("SLOT_TAKEN");
  if (!opts.skipLeadCheck) {
    const { date: today, minutes } = nowInSpa();
    if (input.date < today || (input.date === today && startMin < minutes + settings.bookingLeadMin)) throw new BookingError("PAST");
  }
  const endTime = toHHMM(endMin);

  // D1 has no interactive transactions: check, insert, then re-check and roll back
  // our own row if a concurrent request filled the slot first. D1 serialises writes,
  // so the post-insert count is authoritative.
  if (!(await isSlotFree(prisma, input.date, input.startTime, endTime, settings.capacity))) throw new BookingError("SLOT_TAKEN");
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
          status: input.source === "ADMIN" ? "CONFIRMED" : "PENDING",
        },
        include: { service: true },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002" && attempt < 4) continue;
      throw e;
    }
  }
  if (!created) throw new Error("code collision");
  const overlapping = await prisma.booking.count({
    where: { date: input.date, status: { in: ["PENDING", "CONFIRMED"] }, startTime: { lt: endTime }, endTime: { gt: input.startTime } },
  });
  if (overlapping > settings.capacity) {
    await prisma.booking.delete({ where: { id: created.id } });
    throw new BookingError("SLOT_TAKEN");
  }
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

export async function changeStatus(id: string, next: BookingStatus) {
  const booking = await prisma.booking.findUnique({ where: { id }, include: { service: true } });
  if (!booking) throw new BookingError("NOT_FOUND");
  if (!TRANSITIONS[booking.status as BookingStatus].includes(next)) throw new BookingError("INVALID_STATE", `${booking.status} → ${next}`);
  const updated = await prisma.booking.update({ where: { id }, data: { status: next }, include: { service: true } });
  if (next === "CONFIRMED") await onBookingConfirmed(updated);
  if (next === "CANCELLED") await onBookingCancelled(updated);
  return updated;
}

export async function lookupBooking(code: string, phone: string) {
  return prisma.booking.findFirst({ where: { code: code.trim().toUpperCase(), phone: phone.trim() }, include: { service: true } });
}

/** Customer self-cancel: must be before cancelLeadMin ahead of start. */
export async function customerCancel(code: string, phone: string) {
  const booking = await lookupBooking(code, phone);
  if (!booking) throw new BookingError("NOT_FOUND");
  const settings = await getSettings();
  const startsAt = spaDateTime(booking.date, booking.startTime).getTime();
  if (startsAt - Date.now() < settings.cancelLeadMin * 60_000) throw new BookingError("TOO_LATE");
  return changeStatus(booking.id, "CANCELLED");
}
