/**
 * Runtime secrets. In development they fall back to well-known values so the app
 * runs out of the box; in production a missing secret returns null and the
 * feature that needs it (admin login, session signing) stays disabled.
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * A Worker var/secret. Deployed, OpenNext copies them into process.env; in `next dev`
 * values from .dev.vars only live on the Cloudflare context, so look there too.
 */
export function runtimeEnv(name: string): string | undefined {
  const v = process.env[name]?.trim();
  if (v) return v;
  try {
    const env = getCloudflareContext().env as unknown as Record<string, unknown>;
    const c = env[name];
    return typeof c === "string" && c.trim() ? c.trim() : undefined;
  } catch {
    return undefined;
  }
}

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
