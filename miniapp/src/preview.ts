// Preview mode (opened by the admin "Mini App preview" page with ?preview=1).
// Reads (services, slots, settings) hit the real API; writes are simulated in the
// browser so clicking through the flow never creates bookings, sessions or customers.
import type { Booking, Profile, Service } from "./api";

const FLAG = "spa_preview";
const STORE = "spa_preview_bookings";

function detect(): boolean {
  try {
    const q = new URLSearchParams(window.location.search);
    if (q.has("preview")) sessionStorage.setItem(FLAG, "1");
    if (q.has("reset")) { sessionStorage.removeItem(STORE); sessionStorage.removeItem("spa_preview_profile"); } // admin "Clear test bookings"
    return sessionStorage.getItem(FLAG) === "1";
  } catch {
    return false;
  }
}

export const IS_PREVIEW = typeof window !== "undefined" && detect();

export const PREVIEW_PROFILE: Profile = { zaloUserId: "preview", name: "Khách xem trước", phone: "0900000000", email: null, birthday: null, gender: null };
const PROFILE = "spa_preview_profile";
/** Profile edits in preview live in this tab only. */
const previewProfile = (): Profile => {
  try { return { ...PREVIEW_PROFILE, ...(JSON.parse(sessionStorage.getItem(PROFILE) || "{}") as Partial<Profile>) }; } catch { return PREVIEW_PROFILE; }
};

const load = (): Booking[] => {
  try { return JSON.parse(sessionStorage.getItem(STORE) || "[]") as Booking[]; } catch { return []; }
};
const save = (list: Booking[]) => sessionStorage.setItem(STORE, JSON.stringify(list));

const addMinutes = (hm: string, min: number) => {
  const [h, m] = hm.split(":").map(Number);
  const t = h * 60 + m + min;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

type Out = { status: number; data: unknown };
const ok = (data: unknown, status = 200): Out => ({ status, data });

/**
 * Returns a simulated response for write calls, or null to let the request go to the API.
 * `services` loads the real service list (to fill the fake booking).
 */
export async function previewResponse(path: string, init: RequestInit, services: () => Promise<Service[]>): Promise<Out | null> {
  const method = (init.method || "GET").toUpperCase();
  const body = init.body ? (JSON.parse(String(init.body)) as Record<string, string> & { addonIds?: string[] }) : {};

  if (path.startsWith("/api/zalo/profile")) {
    if (method === "POST") { const p: Profile = { ...PREVIEW_PROFILE, ...body } as Profile; sessionStorage.setItem(PROFILE, JSON.stringify(p)); return ok({ profile: p }); }
    return ok({ profile: previewProfile() });
  }
  if (path.startsWith("/api/zalo/auth")) return ok({ session: "preview", profile: previewProfile() });
  if (path.startsWith("/api/zalo/my-bookings")) return ok({ bookings: load() });
  // The preview customer is not a real one: no courses.
  if (path.startsWith("/api/zalo/packages")) return ok({ packages: [], phoneVerified: true });

  if (method === "POST" && path === "/api/bookings") {
    const svc = (await services()).find((s) => s.id === body.serviceId);
    if (!svc) return ok({ error: "SERVICE_NOT_FOUND" }, 404);
    const extras = (svc.addons ?? []).filter((a) => (body.addonIds ?? []).includes(a.id));
    const extraMin = extras.reduce((n, a) => n + a.durationMin, 0);
    const booking: Booking = {
      code: `PREVIEW-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      serviceId: svc.id,
      rescheduleCount: 0,
      depositAmount: 0,
      paymentStatus: "NONE",
      expiresAt: null,
      staff: null,
      date: body.date,
      startTime: body.startTime,
      endTime: addMinutes(body.startTime, svc.durationMin + extraMin),
      status: "PENDING",
      customerName: body.customerName,
      phone: body.phone,
      note: body.note || null,
      service: { nameVi: svc.name, nameEn: svc.name, price: svc.price, durationMin: svc.durationMin, slug: svc.slug },
      addons: extras.map((a) => ({ nameVi: a.name, nameEn: a.name, price: a.price, durationMin: a.durationMin })),
      totalPrice: svc.price + extras.reduce((n, a) => n + a.price, 0),
    };
    save([booking, ...load()]);
    return ok({ booking, payUrl: null }, 201);
  }

  const code = path.startsWith("/api/bookings/lookup")
    ? new URLSearchParams(path.split("?")[1] || "").get("code") || ""
    : decodeURIComponent(path.match(/\/api\/bookings\/([^/?]+)/)?.[1] || "");
  if (code.startsWith("PREVIEW-")) {
    const list = load();
    const b = list.find((x) => x.code === code);
    if (!b) return ok({ error: "NOT_FOUND" }, 404);
    if (path.endsWith("/cancel")) b.status = "CANCELLED";
    if (path.endsWith("/reschedule")) {
      b.date = body.date;
      b.endTime = addMinutes(body.startTime, b.service.durationMin + (b.addons ?? []).reduce((n, a) => n + a.durationMin, 0));
      b.startTime = body.startTime;
      b.rescheduleCount += 1;
    }
    save(list);
    return ok({ booking: b });
  }
  // Any other write (pay, review…) is a no-op in preview.
  if (method !== "GET") return ok({ error: "PREVIEW" }, 409);
  return null;
}
