import { NextResponse } from "next/server";
import { vnpay } from "@/lib/payments/vnpay";
import { applyPayment } from "@/lib/payments/service";

export const dynamic = "force-dynamic";

const MESSAGES: Record<string, string> = {
  "00": "Confirm Success",
  "01": "Order not found",
  "02": "Order already confirmed",
  "04": "Invalid amount",
  "97": "Invalid signature",
  "99": "Unknown error",
};

/** VNPay server-to-server notification. Must answer { RspCode, Message } with HTTP 200. */
export async function GET(req: Request) {
  try {
    const outcome = await applyPayment(await vnpay.verifyCallback(new URL(req.url).searchParams));
    return NextResponse.json({ RspCode: outcome.code, Message: MESSAGES[outcome.code] });
  } catch (e) {
    console.error("vnpay ipn", e);
    return NextResponse.json({ RspCode: "99", Message: MESSAGES["99"] });
  }
}
