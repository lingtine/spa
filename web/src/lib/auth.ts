import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { secret, sessionKey } from "./secrets";

const COOKIE = "spa_admin";

export type LoginResult = "ok" | "invalid" | "not_configured";

export async function login(username: string, password: string): Promise<LoginResult> {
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
  const token = await new SignJWT({ sub: username, role: "admin" }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("7d").sign(key);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 7 * 24 * 3600, secure: process.env.NODE_ENV === "production" });
  return "ok";
}

export async function logout() {
  (await cookies()).delete(COOKIE);
}

export async function getAdmin(): Promise<{ username: string } | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  const key = sessionKey();
  if (!token || !key) return null;
  try {
    const { payload } = await jwtVerify(token, key);
    return payload.role === "admin" ? { username: String(payload.sub) } : null;
  } catch {
    return null;
  }
}

export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) throw new Error("UNAUTHORIZED");
  return admin;
}
