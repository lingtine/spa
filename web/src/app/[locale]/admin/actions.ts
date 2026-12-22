"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { login, logout, requireAdmin } from "@/lib/auth";
import { changeStatus, createBooking, createBookingSchema, BookingError, type BookingStatus } from "@/lib/booking";
import { resendNotification, sendReminders } from "@/lib/zns/events";

function back(locale: string, path: string) {
  revalidatePath(`/${locale}/admin`, "layout");
  redirect(`/${locale}/admin${path}`);
}

export async function loginAction(_: unknown, formData: FormData) {
  const locale = String(formData.get("locale") || "vi");
  const result = await login(String(formData.get("username") || ""), String(formData.get("password") || ""));
  if (result !== "ok") return { error: result };
  redirect(`/${locale}/admin`);
}

export async function logoutAction(formData: FormData) {
  await logout();
  redirect(`/${String(formData.get("locale") || "vi")}/admin/login`);
}

export async function setStatusAction(formData: FormData) {
  await requireAdmin();
  const locale = String(formData.get("locale") || "vi");
  const id = String(formData.get("id"));
  const status = String(formData.get("status")) as BookingStatus;
  try { await changeStatus(id, status); } catch (e) { if (!(e instanceof BookingError)) throw e; }
  revalidatePath(`/${locale}/admin`, "layout");
}

export async function manualBookingAction(_: unknown, formData: FormData): Promise<{ error?: string; ok?: boolean }> {
  await requireAdmin();
  const locale = String(formData.get("locale") || "vi");
  const parsed = createBookingSchema.safeParse({
    serviceId: formData.get("serviceId"), date: formData.get("date"), startTime: formData.get("startTime"),
    customerName: formData.get("customerName"), phone: formData.get("phone"), note: formData.get("note") || "",
    locale: "vi", source: "ADMIN",
  });
  if (!parsed.success) return { error: "validation" };
  try { await createBooking(parsed.data, { skipLeadCheck: true }); }
  catch (e) { return { error: e instanceof BookingError ? e.code : "server" }; }
  revalidatePath(`/${locale}/admin`, "layout");
  return { ok: true };
}

const serviceSchema = z.object({
  id: z.string().optional(),
  slug: z.string().trim().min(2).regex(/^[a-z0-9-]+$/),
  nameVi: z.string().trim().min(1), nameEn: z.string().trim().min(1),
  descVi: z.string().trim().default(""), descEn: z.string().trim().default(""),
  category: z.string().trim().min(1),
  price: z.coerce.number().int().min(0), durationMin: z.coerce.number().int().min(15).max(600),
  sortOrder: z.coerce.number().int().default(0),
  active: z.coerce.boolean().default(true),
});

export async function saveServiceAction(formData: FormData) {
  await requireAdmin();
  const locale = String(formData.get("locale") || "vi");
  const raw = Object.fromEntries(formData.entries());
  const data = serviceSchema.parse({ ...raw, active: raw.active === "on" || raw.active === "true" });
  const { id, ...rest } = data;
  if (id) await prisma.service.update({ where: { id }, data: rest });
  else await prisma.service.create({ data: rest });
  back(locale, "/services");
}

export async function toggleServiceAction(formData: FormData) {
  await requireAdmin();
  const locale = String(formData.get("locale") || "vi");
  const id = String(formData.get("id"));
  const s = await prisma.service.findUnique({ where: { id } });
  if (s) await prisma.service.update({ where: { id }, data: { active: !s.active } });
  revalidatePath(`/${locale}/admin/services`);
}

export async function saveSettingsAction(formData: FormData) {
  await requireAdmin();
  const locale = String(formData.get("locale") || "vi");
  const s = z.object({
    spaName: z.string().trim().min(1), hotline: z.string().trim().min(1), address: z.string().trim().min(1),
    openTime: z.string().regex(/^\d{2}:\d{2}$/), closeTime: z.string().regex(/^\d{2}:\d{2}$/),
    slotMinutes: z.coerce.number().int().min(10).max(120), capacity: z.coerce.number().int().min(1).max(50),
    bookingLeadMin: z.coerce.number().int().min(0), reminderHoursBefore: z.coerce.number().int().min(1).max(72),
    cancelLeadMin: z.coerce.number().int().min(0),
  }).parse(Object.fromEntries(formData.entries()));
  await prisma.setting.upsert({ where: { id: 1 }, update: s, create: { id: 1, ...s } });
  // This legacy form has a single open/close pair: apply it to every weekday.
  await prisma.businessHours.updateMany({ data: { openTime: s.openTime, closeTime: s.closeTime } });
  revalidatePath(`/${locale}`, "layout");
}

export async function addDayOffAction(formData: FormData) {
  await requireAdmin();
  const locale = String(formData.get("locale") || "vi");
  const date = String(formData.get("date"));
  const reason = String(formData.get("reason") || "");
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) await prisma.dayOff.upsert({ where: { date }, update: { reason }, create: { date, reason } });
  revalidatePath(`/${locale}/admin/settings`);
}

export async function removeDayOffAction(formData: FormData) {
  await requireAdmin();
  const locale = String(formData.get("locale") || "vi");
  await prisma.dayOff.delete({ where: { id: String(formData.get("id")) } }).catch(() => {});
  revalidatePath(`/${locale}/admin/settings`);
}

export async function resendAction(formData: FormData) {
  await requireAdmin();
  const locale = String(formData.get("locale") || "vi");
  await resendNotification(String(formData.get("id")));
  revalidatePath(`/${locale}/admin/notifications`);
}

export async function runRemindersAction(formData: FormData) {
  await requireAdmin();
  const locale = String(formData.get("locale") || "vi");
  await sendReminders();
  revalidatePath(`/${locale}/admin`, "layout");
}
