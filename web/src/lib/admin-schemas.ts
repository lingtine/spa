import { z } from "zod";

export const serviceSchema = z.object({
  slug: z.string().trim().min(2).regex(/^[a-z0-9-]+$/),
  nameVi: z.string().trim().min(1),
  nameEn: z.string().trim().min(1),
  descVi: z.string().trim().default(""),
  descEn: z.string().trim().default(""),
  category: z.string().trim().min(1),
  price: z.coerce.number().int().min(0),
  durationMin: z.coerce.number().int().min(5).max(600),
  imageUrl: z.string().trim().url().nullable().optional().or(z.literal("").transform(() => null)),
  sortOrder: z.coerce.number().int().default(0),
  active: z.boolean().default(true),
  resourceTypeId: z.string().min(1).nullable().optional().or(z.literal("").transform(() => null)),
  isAddon: z.boolean().optional(),
  /** Main service: add-ons it allows. Add-on: main services it applies to. Omitted = unchanged. */
  addonIds: z.array(z.string().min(1)).optional(),
  mainIds: z.array(z.string().min(1)).optional(),
});

export const settingsSchema = z.object({
  spaName: z.string().trim().min(1),
  hotline: z.string().trim().min(1),
  address: z.string().trim().min(1),
  // Derived from weekly business hours now; still accepted from older clients.
  openTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  closeTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  slotMinutes: z.coerce.number().int().min(10).max(120),
  capacity: z.coerce.number().int().min(1).max(50),
  bookingLeadMin: z.coerce.number().int().min(0),
  reminderHoursBefore: z.coerce.number().int().min(1).max(72),
  cancelLeadMin: z.coerce.number().int().min(0),
  // Fields below are optional so an older client that omits them keeps the stored value.
  bufferMin: z.coerce.number().int().min(0).max(120).optional(),
  maxAdvanceDays: z.coerce.number().int().min(1).max(365).optional(),
  autoConfirm: z.boolean().optional(),
  pendingExpireMin: z.coerce.number().int().min(0).max(10080).optional(),
  noShowBlockThreshold: z.coerce.number().int().min(0).max(20).optional(),
  depositMode: z.enum(["NONE", "ALL", "NO_SHOW"]).optional(),
  depositType: z.enum(["FIXED", "PERCENT"]).optional(),
  depositValue: z.coerce.number().int().min(0).max(100_000_000).optional(),
  depositExpireMin: z.coerce.number().int().min(5).max(1440).optional(),
  privacyPolicy: z.string().max(20_000).optional(),
  termsOfUse: z.string().max(20_000).optional(),
  packageRemindDays: z.coerce.number().int().min(0).max(365).optional(),
  packageNoShowUsesSession: z.boolean().optional(),
});

export const customerSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().email().nullable().optional().or(z.literal("").transform(() => null)),
  note: z.string().trim().max(1000).nullable().optional(),
  blocked: z.boolean(),
});

const hhmm = z.string().regex(/^\d{2}:\d{2}$/);
export const businessHoursSchema = z
  .array(
    z.object({
      weekday: z.number().int().min(0).max(6),
      closed: z.boolean(),
      openTime: hhmm,
      closeTime: hhmm,
      breakStart: hhmm.nullable().optional().or(z.literal("").transform(() => null)),
      breakEnd: hhmm.nullable().optional().or(z.literal("").transform(() => null)),
    })
    .refine((d) => d.closed || d.openTime < d.closeTime, { message: "openTime must be before closeTime" })
    .refine((d) => !d.breakStart === !d.breakEnd, { message: "breakStart and breakEnd go together" })
    .refine((d) => !d.breakStart || !d.breakEnd || (d.openTime <= d.breakStart && d.breakStart < d.breakEnd && d.breakEnd <= d.closeTime), {
      message: "break must be inside opening hours",
    }),
  )
  .length(7);

export const staffSchema = z.object({
  name: z.string().trim().min(1).max(80),
  avatarUrl: z.string().trim().url().nullable().optional().or(z.literal("").transform(() => null)),
  bio: z.string().trim().max(300).nullable().optional(),
  active: z.boolean().default(true),
  sortOrder: z.coerce.number().int().default(0),
  serviceIds: z.array(z.string().min(1)).default([]),
  shifts: z
    .array(z.object({ weekday: z.number().int().min(0).max(6), start: hhmm, end: hhmm }).refine((s) => s.start < s.end, { message: "start must be before end" }))
    .default([]),
});

export const timeOffSchema = z
  .object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    start: hhmm.nullable().optional().or(z.literal("").transform(() => null)),
    end: hhmm.nullable().optional().or(z.literal("").transform(() => null)),
    reason: z.string().trim().max(200).nullable().optional(),
  })
  .refine((t) => !t.start === !t.end && (!t.start || !t.end || t.start < t.end), { message: "start/end must both be set, start before end" });

export const resourceSchema = z.object({
  name: z.string().trim().min(1).max(80),
  quantity: z.coerce.number().int().min(1).max(100),
});
