/** Deposit rules, kept pure so they are easy to test. */

export type DepositSettings = { depositMode: string; depositType: string; depositValue: number };

/** Gateways reject tiny amounts; VNPay's floor is 5,000đ. */
export const MIN_DEPOSIT = 10_000;

/** Amount for a service price, ignoring who books: FIXED in VND or PERCENT rounded to 1,000đ, never above the price. */
export function depositValueFor(s: DepositSettings, price: number): number {
  const raw = s.depositType === "FIXED" ? s.depositValue : Math.round((price * s.depositValue) / 100 / 1000) * 1000;
  if (raw <= 0 || price <= 0) return 0;
  return Math.min(price, Math.max(MIN_DEPOSIT, raw));
}

/**
 * Deposit for an online booking. `force` is set when the customer crossed the no-show
 * threshold: they may still book, but only with a deposit.
 */
export function depositFor(s: DepositSettings, price: number, customer: { noShowCount: number } | null, force = false): number {
  if (s.depositMode === "NONE") return 0;
  const applies = force || s.depositMode === "ALL" || (s.depositMode === "NO_SHOW" && (customer?.noShowCount ?? 0) > 0);
  return applies ? depositValueFor(s, price) : 0;
}
