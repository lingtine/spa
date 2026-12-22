export type CreatePaymentArgs = {
  txnRef: string;
  amount: number;
  orderInfo: string;
  returnUrl: string;
  ipAddr: string;
  locale: "vi" | "en";
  expiresAt?: Date | null;
  now?: Date;
};

export type CallbackResult = {
  /** Signature checks out. Nothing else can be trusted when false. */
  valid: boolean;
  txnRef: string;
  amount: number;
  success: boolean;
  providerRef: string | null;
  raw: Record<string, string>;
};

/** A gateway adapter. VNPay first; Zalo Checkout (Mini App) can implement the same contract. */
export interface PaymentProvider {
  name: string;
  configured(): boolean;
  createPaymentUrl(args: CreatePaymentArgs): Promise<string>;
  verifyCallback(params: URLSearchParams): Promise<CallbackResult>;
}
