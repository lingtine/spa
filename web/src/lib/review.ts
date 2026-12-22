import { SignJWT, jwtVerify } from "jose";
import { sessionKey } from "./secrets";

/**
 * Review links carry a signed token so only the customer who received the ZNS can
 * rate that booking. role "review" keeps these tokens useless as admin tokens.
 */
export async function reviewToken(code: string): Promise<string | null> {
  const key = sessionKey();
  if (!key) return null;
  return new SignJWT({ code, role: "review" }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("30d").sign(key);
}

export async function verifyReviewToken(code: string, token: string | null | undefined): Promise<boolean> {
  const key = sessionKey();
  if (!key || !token) return false;
  try {
    const { payload } = await jwtVerify(token, key);
    return payload.role === "review" && payload.code === code;
  } catch {
    return false;
  }
}

export async function reviewUrl(code: string, locale: string): Promise<string | null> {
  const token = await reviewToken(code);
  if (!token) return null;
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
  return `${base}/${locale === "en" ? "en" : "vi"}/review/${code}?t=${encodeURIComponent(token)}`;
}
