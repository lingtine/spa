/**
 * Runtime secrets. In development they fall back to well-known values so the app
 * runs out of the box; in production a missing secret returns null and the
 * feature that needs it (admin login, session signing) stays disabled.
 */
const DEV_FALLBACK: Record<string, string> = {
  ADMIN_USER: "admin",
  ADMIN_PASSWORD: "admin123",
  SESSION_SECRET: "dev-secret-change-me",
};

export function secret(name: "ADMIN_USER" | "ADMIN_PASSWORD" | "SESSION_SECRET"): string | null {
  // Trim: values pasted into GitHub/Cloudflare secret forms often carry a trailing newline.
  const v = process.env[name]?.trim();
  if (v) return v;
  return process.env.NODE_ENV === "production" ? null : DEV_FALLBACK[name] ?? null;
}

export function sessionKey(): Uint8Array | null {
  const s = secret("SESSION_SECRET");
  return s ? new TextEncoder().encode(s) : null;
}
