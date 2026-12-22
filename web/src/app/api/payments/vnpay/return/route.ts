import { NextResponse } from "next/server";
import { vnpay } from "@/lib/payments/vnpay";
import { applyPayment } from "@/lib/payments/service";
import { routing } from "@/i18n/routing";

/** Locale for a redirect we cannot tie to a booking: next-intl cookie, then Accept-Language, then default. */
function requestLocale(req: Request): string {
  const cookie = req.headers.get("cookie")?.match(/(?:^|;\s*)NEXT_LOCALE=([^;]+)/)?.[1];
  const locales = routing.locales as readonly string[];
  if (cookie && locales.includes(decodeURIComponent(cookie))) return decodeURIComponent(cookie);
  const langs = (req.headers.get("accept-language") || "")
    .split(",")
    .map((part) => { const [tag, q] = part.trim().split(";q="); return { lang: tag.toLowerCase().split("-")[0], q: q ? Number(q) : 1 }; })
    .filter((x) => x.lang && !Number.isNaN(x.q))
    .sort((a, b) => b.q - a.q);
  return langs.find((x) => locales.includes(x.lang))?.lang ?? routing.defaultLocale;
}

export const dynamic = "force-dynamic";

/**
 * Browser lands here after paying. The IPN is the source of truth, but applying the
 * (signed) result here too keeps local/sandbox setups working where VNPay cannot reach
 * the IPN URL. applyPayment is idempotent.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const outcome = await applyPayment(await vnpay.verifyCallback(url.searchParams));
  if (!outcome.bookingCode) return NextResponse.redirect(new URL(`/${requestLocale(req)}/booking/lookup?payment=invalid`, url.origin));
  const target = new URL(`/${outcome.locale === "en" ? "en" : "vi"}/booking/success/${outcome.bookingCode}`, url.origin);
  target.searchParams.set("payment", outcome.paid ? "ok" : "failed");
  return NextResponse.redirect(target);
}
