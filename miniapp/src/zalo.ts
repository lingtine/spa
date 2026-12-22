import { getAccessToken, getPhoneNumber, getUserInfo, followOA, openChat, getSystemInfo, openWebview, openPhone, events, EventName } from "zmp-sdk/apis";
import { api, getSession, setSession, type Booking, type Profile } from "./api";

export const IN_ZALO = typeof window !== "undefined" && /Zalo/i.test(navigator.userAgent);

/** "token": getAccessToken failed (no Zalo info); "auth": backend refused or unreachable. */
export class ZaloLoginError extends Error {
  constructor(public reason: "token" | "auth") { super(reason); }
}

export type LoginResult = { profile: Profile; phoneDenied: boolean };

/**
 * Resolve the Zalo user through the backend.
 * In Zalo: accessToken + phone token (needs the getPhoneNumber permission approved on the Zalo app).
 * `phoneDenied` is true when a phone was asked for but the user declined or Zalo returned none.
 * Outside Zalo (dev in browser): a stable fake id so the flow can be exercised end to end.
 */
export async function loginWithZalo(withPhone: boolean): Promise<LoginResult> {
  if (IN_ZALO) {
    let accessToken: string;
    try { accessToken = await getAccessToken({}); } catch { throw new ZaloLoginError("token"); }
    if (!accessToken) throw new ZaloLoginError("token");
    let phoneToken: string | undefined;
    if (withPhone) {
      try { const r = await getPhoneNumber({}); phoneToken = r.token; } catch { /* user declined */ }
    }
    const res = await api.zaloAuth({ accessToken, phoneToken });
    if (!res.ok || !res.data.session) throw new ZaloLoginError("auth");
    setSession(res.data.session);
    try { const u = await getUserInfo({ autoRequestPermission: true }); res.data.profile.name ||= u.userInfo.name; } catch { /* ignore */ }
    return { profile: res.data.profile, phoneDenied: withPhone && !res.data.profile.phone };
  }
  let devUserId = localStorage.getItem("dev_zalo_id");
  if (!devUserId) { devUserId = `dev-${Math.random().toString(36).slice(2, 10)}`; localStorage.setItem("dev_zalo_id", devUserId); }
  const res = await api.zaloAuth({ devUserId, devName: "Khách Zalo (dev)" });
  if (!res.ok || !res.data.session) throw new ZaloLoginError("auth");
  setSession(res.data.session);
  return { profile: res.data.profile, phoneDenied: withPhone && !res.data.profile.phone };
}

/**
 * My bookings with session recovery: logs in when there is no session, and on 401
 * (expired/revoked session) clears it and logs in again once.
 * Returns null when login failed; `profile` is set when a (re)login happened.
 */
export async function fetchMyBookings(): Promise<{ bookings: Booking[] | null; profile?: Profile; network?: boolean }> {
  let profile: Profile | undefined;
  const login = async () => { profile = (await loginWithZalo(false)).profile; };
  try {
    if (!getSession()) await login();
    let r = await api.myBookings();
    if (r.status === 401) { setSession(null); await login(); r = await api.myBookings(); }
    if (r.ok) return { bookings: r.data.bookings, profile };
    return { bookings: null, profile, network: r.status === 0 };
  } catch {
    return { bookings: null, profile };
  }
}

export async function followSpaOA() {
  const id = import.meta.env.VITE_ZALO_OA_ID;
  if (!id) return;
  try { await followOA({ id }); } catch { /* ignore */ }
}

export async function chatWithOA() {
  const id = import.meta.env.VITE_ZALO_OA_ID;
  if (!id) return;
  try { await openChat({ type: "oa", id }); } catch { /* ignore */ }
}

/** Call the spa: Zalo's dialer inside Zalo, tel: in the browser. */
export async function callHotline(phone: string) {
  const n = phone.replace(/[^\d+]/g, "");
  if (!n) return;
  if (IN_ZALO) {
    try { await openPhone({ phoneNumber: n }); return; } catch { /* fall back */ }
  }
  window.location.href = `tel:${n}`;
}

/** Directions to the spa: Google Maps in a Zalo webview, a new tab in the browser. */
export async function openMaps(address: string) {
  const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  if (IN_ZALO) {
    try { await openWebview({ url, config: { style: "normal" } }); return; } catch { /* fall back */ }
  }
  window.open(url, "_blank");
}

export async function zaloLanguage(): Promise<"vi" | "en"> {
  try { const info = await getSystemInfo(); return String(info.language || "vi").startsWith("en") ? "en" : "vi"; } catch { return "vi"; }
}

/** Open the payment gateway: a full-screen webview inside Zalo, a new tab in the browser. */
export async function openPayment(url: string) {
  if (IN_ZALO) {
    try { await openWebview({ url, config: { style: "normal" } }); return; } catch { /* fall back below */ }
  }
  window.open(url, "_blank");
}

/**
 * Run `cb` whenever the user comes back to the app: tab visible/focused again,
 * Mini App resumed, or the payment webview closed. Returns an unsubscribe function.
 */
export function onAppReturn(cb: () => void) {
  const onVis = () => { if (document.visibilityState === "visible") cb(); };
  document.addEventListener("visibilitychange", onVis);
  window.addEventListener("focus", cb);
  try { events.on(EventName.AppResumed, cb); events.on(EventName.WebviewClosed, cb); } catch { /* not in Zalo */ }
  return () => {
    document.removeEventListener("visibilitychange", onVis);
    window.removeEventListener("focus", cb);
    try { events.off(EventName.AppResumed, cb); events.off(EventName.WebviewClosed, cb); } catch { /* ignore */ }
  };
}
