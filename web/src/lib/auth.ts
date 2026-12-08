import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

const COOKIE = "spa_admin";

function secret() {
  return new TextEncoder().encode(process.env.SESSION_SECRET || "dev-secret-change-me");
}

export async function login(username: string, password: string) {
  const ok = username === (process.env.ADMIN_USER || "admin") && password === (process.env.ADMIN_PASSWORD || "admin123");
  if (!ok) return false;
  const token = await new SignJWT({ sub: username, role: "admin" }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("7d").sign(secret());
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 7 * 24 * 3600, secure: process.env.NODE_ENV === "production" });
  return true;
}

export async function logout() {
  (await cookies()).delete(COOKIE);
}

export async function getAdmin(): Promise<{ username: string } | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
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
