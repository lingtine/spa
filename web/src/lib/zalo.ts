import { SignJWT, jwtVerify } from "jose";
import { sessionKey } from "./secrets";

/** Exchange Mini App tokens for the user's Zalo id, name and phone. */
export async function resolveZaloUser(accessToken: string, phoneToken?: string) {
  const secretKey = process.env.ZALO_APP_SECRET || "";
  const meRes = await fetch("https://graph.zalo.me/v2.0/me?fields=id,name,picture", { headers: { access_token: accessToken } });
  const me = (await meRes.json()) as { id?: string; name?: string; error?: number; message?: string };
  if (!me.id) throw new Error(me.message || "zalo_me_failed");

  let phone: string | undefined;
  if (phoneToken && secretKey) {
    const res = await fetch("https://graph.zalo.me/v2.0/me/info", { headers: { access_token: accessToken, code: phoneToken, secret_key: secretKey } });
    const data = (await res.json()) as { data?: { number?: string }; error?: number };
    const num = data.data?.number;
    if (num) phone = num.startsWith("84") ? `0${num.slice(2)}` : num;
  }
  return { zaloUserId: me.id, name: me.name ?? "", phone };
}

export async function signZaloSession(zaloUserId: string) {
  const key = sessionKey();
  if (!key) throw new Error("SESSION_SECRET is not set");
  return new SignJWT({ sub: zaloUserId, kind: "zalo" }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("30d").sign(key);
}

export async function verifyZaloSession(token: string | null): Promise<string | null> {
  const key = sessionKey();
  if (!token || !key) return null;
  try {
    const { payload } = await jwtVerify(token, key);
    return payload.kind === "zalo" ? String(payload.sub) : null;
  } catch {
    return null;
  }
}
