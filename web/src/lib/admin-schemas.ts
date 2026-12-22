import { z } from "zod";

export const serviceSchema = z.object({
  slug: z.string().trim().min(2).regex(/^[a-z0-9-]+$/),
  nameVi: z.string().trim().min(1),
  nameEn: z.string().trim().min(1),
  descVi: z.string().trim().default(""),
  descEn: z.string().trim().default(""),
  category: z.string().trim().min(1),
  price: z.coerce.number().int().min(0),
  durationMin: z.coerce.number().int().min(15).max(600),
  imageUrl: z.string().trim().url().nullable().optional().or(z.literal("").transform(() => null)),
  sortOrder: z.coerce.number().int().default(0),
  active: z.boolean().default(true),
});

export const settingsSchema = z.object({
  spaName: z.string().trim().min(1),
  hotline: z.string().trim().min(1),
  address: z.string().trim().min(1),
  openTime: z.string().regex(/^\d{2}:\d{2}$/),
  closeTime: z.string().regex(/^\d{2}:\d{2}$/),
  slotMinutes: z.coerce.number().int().min(10).max(120),
  capacity: z.coerce.number().int().min(1).max(50),
  bookingLeadMin: z.coerce.number().int().min(0),
  reminderHoursBefore: z.coerce.number().int().min(1).max(72),
  cancelLeadMin: z.coerce.number().int().min(0),
  bufferMin: z.coerce.number().int().min(0).max(120).default(0),
  maxAdvanceDays: z.coerce.number().int().min(1).max(365).default(60),
  autoConfirm: z.boolean().default(false),
  pendingExpireMin: z.coerce.number().int().min(0).max(10080).default(0),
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
