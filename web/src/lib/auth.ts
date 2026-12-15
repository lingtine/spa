import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { secret, sessionKey } from "./secrets";

const COOKIE = "spa_admin";

export type LoginResult = "ok" | "invalid" | "not_configured";

/** Kiểm tra tài khoản admin (dùng chung cho admin cũ bằng cookie và API Bearer). */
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

export async function login(username: string, password: string): Promise<LoginResult> {
  const result = checkCredentials(username, password);
  if (result !== "ok") return result;
  const token = await issueAdminToken(username);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 7 * 24 * 3600, secure: process.env.NODE_ENV === "production" });
  return "ok";
}

export async function logout() {
  (await cookies()).delete(COOKIE);
}

export async function getAdmin(): Promise<{ username: string } | null> {
  return verifyAdminToken((await cookies()).get(COOKIE)?.value);
}

export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) throw new Error("UNAUTHORIZED");
  return admin;
}
