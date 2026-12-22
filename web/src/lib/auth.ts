import { SignJWT, jwtVerify } from "jose";
import { secret, sessionKey } from "./secrets";

export type LoginResult = "ok" | "invalid" | "not_configured";

/** Kiểm tra tài khoản admin (API Bearer cho admin SPA). */
export function checkCredentials(username: string, password: string): LoginResult {
  const user = secret("ADMIN_USER");
  const pass = secret("ADMIN_PASSWORD");
  const key = sessionKey();
  if (!user || !pass || !key) {
    console.error("Admin login disabled: ADMIN_PASSWORD or SESSION_SECRET is not set");
    return "not_configured";
  }
  if (username.trim().toLowerCase() !== user.toLowerCase() || password.trim() !== pass) {
    console.warn(`Admin login failed for user "${username.trim()}"`);
    return "invalid";
  }
  return "ok";
}

/** JWT admin 7 ngày, ký bằng SESSION_SECRET. */
export async function issueAdminToken(username: string): Promise<string> {
  const key = sessionKey();
  if (!key) throw new Error("SESSION_SECRET is not set");
  return new SignJWT({ sub: username.trim().toLowerCase(), role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(key);
}

export async function verifyAdminToken(token: string | undefined | null): Promise<{ username: string } | null> {
  const key = sessionKey();
  if (!token || !key) return null;
  try {
    const { payload } = await jwtVerify(token, key);
    return payload.role === "admin" ? { username: String(payload.sub) } : null;
  } catch {
    return null;
  }
}
