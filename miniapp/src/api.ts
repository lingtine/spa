const BASE = (import.meta.env.VITE_API_BASE || "http://localhost:3000").replace(/\/$/, "");

export type Service = { id: string; slug: string; name: string; description: string; category: string; price: number; durationMin: number };
export type Slot = { start: string; end: string; available: boolean; remaining: number; staffIds?: string[] };
export type Staff = { id: string; name: string; avatarUrl: string | null; bio: string | null };
export type Booking = { code: string; serviceId: string; rescheduleCount: number; depositAmount: number; paymentStatus: string; expiresAt: string | null; staff: { id: string; name: string } | null; date: string; startTime: string; endTime: string; status: string; customerName: string; phone: string; note: string | null; service: { nameVi: string; nameEn: string; price: number; durationMin: number; slug: string } };
export type Settings = { spaName: string; hotline: string; address: string; openTime: string; closeTime: string; cancelLeadMin: number };
export type Profile = { zaloUserId: string; name: string; phone?: string };

let session: string | null = localStorage.getItem("spa_session");
export const getSession = () => session;
export function setSession(s: string | null) { session = s; if (s) localStorage.setItem("spa_session", s); else localStorage.removeItem("spa_session"); }

async function req<T>(path: string, init: RequestInit = {}): Promise<{ ok: boolean; status: number; data: T }> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(session ? { Authorization: `Bearer ${session}` } : {}), ...(init.headers || {}) },
  });
  const data = (await res.json().catch(() => ({}))) as T;
  return { ok: res.ok, status: res.status, data };
}

export const api = {
  services: (lang: string) => req<{ services: Service[] }>(`/api/services?locale=${lang}`),
  settings: () => req<Settings>(`/api/settings`),
  staff: (serviceId: string) => req<{ staff: Staff[] }>(`/api/staff?serviceId=${encodeURIComponent(serviceId)}`),
  availability: (date: string, serviceId: string, staffId?: string | null) => req<{ slots: Slot[]; closed: boolean }>(`/api/availability?date=${date}&serviceId=${serviceId}${staffId ? `&staffId=${staffId}` : ""}`),
  pay: (code: string) => req<{ payUrl?: string; error?: string }>(`/api/bookings/${code}/pay`, { method: "POST" }),
  createBooking: (body: Record<string, unknown>) => req<{ booking: Booking; payUrl?: string | null; error?: string }>(`/api/bookings`, { method: "POST", body: JSON.stringify(body) }),
  myBookings: () => req<{ bookings: Booking[] }>(`/api/zalo/my-bookings`),
  reschedule: (code: string, phone: string, date: string, startTime: string) => req<{ booking: Booking; error?: string }>(`/api/bookings/${code}/reschedule`, { method: "POST", body: JSON.stringify({ phone, date, startTime }) }),
  cancel: (code: string, phone: string) => req<{ booking: Booking; error?: string }>(`/api/bookings/${code}/cancel`, { method: "POST", body: JSON.stringify({ phone }) }),
  zaloAuth: (body: Record<string, unknown>) => req<{ session: string; profile: Profile }>(`/api/zalo/auth`, { method: "POST", body: JSON.stringify(body) }),
};
