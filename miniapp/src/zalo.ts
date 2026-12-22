import { getAccessToken, getPhoneNumber, getUserInfo, followOA, openChat, getSystemInfo, openWebview } from "zmp-sdk/apis";
import { api, setSession, type Profile } from "./api";

const IN_ZALO = typeof window !== "undefined" && /Zalo/i.test(navigator.userAgent);

/**
 * Resolve the Zalo user through the backend.
 * In Zalo: accessToken + phone token (needs the getPhoneNumber permission approved on the Zalo app).
 * Outside Zalo (dev in browser): a stable fake id so the flow can be exercised end to end.
 */
export async function loginWithZalo(withPhone: boolean): Promise<Profile> {
  if (IN_ZALO) {
    const accessToken = await getAccessToken({});
    let phoneToken: string | undefined;
    if (withPhone) {
      try { const r = await getPhoneNumber({}); phoneToken = r.token; } catch { /* user declined */ }
    }
    const res = await api.zaloAuth({ accessToken, phoneToken });
    if (!res.ok) throw new Error("zalo_auth_failed");
    setSession(res.data.session);
    try { const u = await getUserInfo({ autoRequestPermission: true }); res.data.profile.name ||= u.userInfo.name; } catch { /* ignore */ }
    return res.data.profile;
  }
  let devUserId = localStorage.getItem("dev_zalo_id");
  if (!devUserId) { devUserId = `dev-${Math.random().toString(36).slice(2, 10)}`; localStorage.setItem("dev_zalo_id", devUserId); }
  const res = await api.zaloAuth({ devUserId, devName: "Khách Zalo (dev)" });
  if (!res.ok) throw new Error("dev_auth_failed");
  setSession(res.data.session);
  return res.data.profile;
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
