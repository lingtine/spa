import { IS_PREVIEW, previewResponse } from "./preview";
const BASE = (import.meta.env.VITE_API_BASE || "http://localhost:3000").replace(/\/$/, "");

export type Addon = { id: string; name: string; price: number; durationMin: number };
export type Service = { id: string; slug: string; name: string; description: string; category: string; price: number; durationMin: number; imageUrl?: string | null; addons?: Addon[] };
export type Slot = { start: string; end: string; available: boolean; remaining: number; staffIds?: string[] };
export type Staff = { id: string; name: string; avatarUrl: string | null; bio: string | null };
export type Booking = { code: string; serviceId: string; rescheduleCount: number; depositAmount: number; paymentStatus: string; expiresAt: string | null; staff: { id: string; name: string } | null; date: string; startTime: string; endTime: string; status: string; customerName: string; phone: string; note: string | null; service: { nameVi: string; nameEn: string; price: number; durationMin: number; slug: string }; addons?: { nameVi: string; nameEn: string; price: number; durationMin: number }[]; totalPrice?: number;
  /** Treatment course paying for the visit (the service itself is prepaid). */
  package?: { id: string; nameVi: string; nameEn: string; totalSessions: number } | null };
/** A treatment course the customer bought: sessions used / booked / still free. */
export type Course = { id: string; nameVi: string; nameEn: string; serviceId: string; service: { slug: string; nameVi: string; nameEn: string; durationMin: number }; totalSessions: number; used: number; booked: number; remaining: number; available: number; expiresOn: string | null; state: "ACTIVE" | "USED_UP" | "EXPIRED" | "CANCELLED"; purchasedAt: string };
export type WeekHours = { weekday: number; closed: boolean; openTime: string; closeTime: string; breakStart: string | null; breakEnd: string | null };
export type DepositMode = "NONE" | "ALL" | "NO_SHOW";
export type Settings = {
  spaName: string; hotline: string; address: string; openTime: string; closeTime: string; cancelLeadMin: number;
  maxAdvanceDays: number; autoConfirm: boolean; pendingExpireMin: number; maxReschedules: number;
  deposit: { mode: DepositMode; type: "PERCENT" | "FIXED"; value: number; expireMin: number };
  weekHours: WeekHours[];
};
export type Gender = "FEMALE" | "MALE" | "OTHER";
export type Profile = { zaloUserId: string; name: string; phone?: string; email?: string | null; birthday?: string | null; gender?: Gender | null };
export type ProfileInput = { name: string; phone: string; email: string; birthday: string; gender: Gender | null };
/** Body of a failed call: business code (SLOT_TAKEN…), "validation" with field issues, "rate_limited"… */
export type ApiError = { error?: string; issues?: Record<string, string[] | undefined> };

let session: string | null = localStorage.getItem("spa_session");
export const getSession = () => session;
export function setSession(s: string | null) { session = s; if (s) localStorage.setItem("spa_session", s); else localStorage.removeItem("spa_session"); }

/** status 0 = network failure (offline, CORS, DNS). */
export type Res<T> = { ok: boolean; status: number; data: T & ApiError };

async function req<T>(path: string, init: RequestInit = {}): Promise<Res<T>> {
  if (IS_PREVIEW) {
    const fake = await previewResponse(path, init, async () => (await req<{ services: Service[] }>(`/api/services?locale=vi`)).data.services ?? []);
    if (fake) return { ok: fake.status < 400, status: fake.status, data: fake.data as T & ApiError };
  }
  try {
    const res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...(session ? { Authorization: `Bearer ${session}` } : {}), ...(init.headers || {}) },
    });
    const data = (await res.json().catch(() => ({}))) as T & ApiError;
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: "network" } as T & ApiError };
  }
}

export const api = {
  services: (lang: string) => req<{ services: Service[] }>(`/api/services?locale=${lang}`),
  settings: () => req<Settings>(`/api/settings`),
  staff: (serviceId: string) => req<{ staff: Staff[] }>(`/api/staff?serviceId=${encodeURIComponent(serviceId)}`),
  /** `extra`: chosen add-on ids (new booking) or the booking's add-on minutes (rescheduling). */
  availability: (date: string, serviceId: string, staffId?: string | null, extra: { addons?: string; extraMin?: number } = {}) =>
    req<{ slots: Slot[]; closed: boolean }>(`/api/availability?date=${date}&serviceId=${serviceId}${staffId ? `&staffId=${staffId}` : ""}${extra.addons ? `&addons=${encodeURIComponent(extra.addons)}` : ""}${extra.extraMin ? `&extraMin=${extra.extraMin}` : ""}`),
  pay: (code: string) => req<{ payUrl?: string }>(`/api/bookings/${code}/pay`, { method: "POST" }),
  createBooking: (body: Record<string, unknown>) => req<{ booking: Booking; payUrl?: string | null }>(`/api/bookings`, { method: "POST", body: JSON.stringify(body) }),
  myBookings: () => req<{ bookings: Booking[] }>(`/api/zalo/my-bookings`),
  /** phoneVerified false: this session has no phone number from Zalo, so no course can be shown. */
  courses: () => req<{ packages: Course[]; phoneVerified?: boolean }>(`/api/zalo/packages`),
  lookup: (code: string, phone: string) => req<{ booking: Booking }>(`/api/bookings/lookup?code=${encodeURIComponent(code.trim().toUpperCase())}&phone=${encodeURIComponent(phone)}`),
  reschedule: (code: string, phone: string, date: string, startTime: string, staffId?: string | null) =>
    req<{ booking: Booking }>(`/api/bookings/${code}/reschedule`, { method: "POST", body: JSON.stringify({ phone, date, startTime, ...(staffId ? { staffId } : {}) }) }),
  cancel: (code: string, phone: string) => req<{ booking: Booking }>(`/api/bookings/${code}/cancel`, { method: "POST", body: JSON.stringify({ phone }) }),
  profile: () => req<{ profile: Profile | null }>(`/api/zalo/profile`),
  saveProfile: (body: ProfileInput) => req<{ profile: Profile }>(`/api/zalo/profile`, { method: "POST", body: JSON.stringify(body) }),
  policies: () => req<{ privacy: string; terms: string; spaName: string }>(`/api/policies`),
  zaloAuth: (body: Record<string, unknown>) => req<{ session: string; profile: Profile }>(`/api/zalo/auth`, { method: "POST", body: JSON.stringify(body) }),
};

/* ---------- pure helpers shared by pages ---------- */

/** Main service + add-ons (older API responses have no totalPrice). */
export const bookingTotal = (b: Booking) => b.totalPrice ?? b.service.price + (b.addons ?? []).reduce((n, a) => n + a.price, 0);

/** Copy of web/src/lib/payments/policy.ts depositValueFor: FIXED in VND or PERCENT rounded to 1,000đ, min 10,000đ, never above price. */
export const MIN_DEPOSIT = 10_000;
export function depositValueFor(s: { depositType: string; depositValue: number }, price: number): number {
  const raw = s.depositType === "FIXED" ? s.depositValue : Math.round((price * s.depositValue) / 100 / 1000) * 1000;
  if (raw <= 0 || price <= 0) return 0;
  return Math.min(price, Math.max(MIN_DEPOSIT, raw));
}

/** "+84 912 345 678" / "84912345678" / "0912.345.678" → "0912345678". */
export function normalizePhone(v: string): string {
  let d = v.replace(/[^\d+]/g, "");
  if (d.startsWith("+84")) d = `0${d.slice(3)}`;
  else if (d.startsWith("84") && d.length === 11) d = `0${d.slice(2)}`;
  return d.replace(/\D/g, "");
}
export const isPhone = (v: string) => /^0\d{9}$/.test(v);

const pad = (n: number) => String(n).padStart(2, "0");
/** Today's date (YYYY-MM-DD) and weekday in spa time (UTC+7). */
export function spaToday(now = Date.now()) {
  const d = new Date(now + 7 * 3600_000);
  return { date: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`, weekday: d.getUTCDay() };
}
// A calendar date has no time zone: read it as UTC midnight so the weekday never shifts.
export const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();
export const spaDateTime = (date: string, hhmm: string) => new Date(`${date}T${hhmm}:00+07:00`);
/** "HH:MM dd/MM" in spa time. */
export function fmtSpaTime(d: Date) {
  const x = new Date(d.getTime() + 7 * 3600_000);
  return `${pad(x.getUTCHours())}:${pad(x.getUTCMinutes())} ${pad(x.getUTCDate())}/${pad(x.getUTCMonth() + 1)}`;
}
export function isClosedDay(settings: Settings | null, date: string) {
  const h = settings?.weekHours?.find((w) => w.weekday === weekdayOf(date));
  return !!h?.closed;
}
