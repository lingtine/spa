import { NextResponse } from "next/server";
import { vnpay } from "@/lib/payments/vnpay";
import { applyPayment } from "@/lib/payments/service";

export const dynamic = "force-dynamic";

/**
 * Browser lands here after paying. The IPN is the source of truth, but applying the
 * (signed) result here too keeps local/sandbox setups working where VNPay cannot reach
 * the IPN URL. applyPayment is idempotent.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const outcome = await applyPayment(await vnpay.verifyCallback(url.searchParams));
  if (!outcome.bookingCode) return NextResponse.redirect(new URL("/vi/booking/lookup?payment=invalid", url.origin));
  const target = new URL(`/${outcome.locale === "en" ? "en" : "vi"}/booking/success/${outcome.bookingCode}`, url.origin);
  target.searchParams.set("payment", outcome.paid ? "ok" : "failed");
  return NextResponse.redirect(target);
}
