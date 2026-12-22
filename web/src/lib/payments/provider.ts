import type { PaymentProvider } from "./types";
import { vnpay } from "./vnpay";

/** The active gateway. Swap or choose per channel here (e.g. Zalo Checkout for the Mini App). */
export function paymentProvider(): PaymentProvider {
  return vnpay;
}
