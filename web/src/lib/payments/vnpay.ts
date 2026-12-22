import { formatInTimeZone } from "date-fns-tz";
import { runtimeEnv } from "../secrets";
import type { CallbackResult, CreatePaymentArgs, PaymentProvider } from "./types";

/**
 * VNPay payment gateway, API v2.1.0. Signatures are HMAC-SHA512 over the sorted,
 * URL-encoded query (spaces as "+"), computed with Web Crypto so it runs on Workers.
 */
const SANDBOX_URL = "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html";

type Config = { tmnCode: string; hashSecret: string; payUrl: string };

function config(): Config | null {
  const tmnCode = runtimeEnv("VNPAY_TMN_CODE");
  const hashSecret = runtimeEnv("VNPAY_HASH_SECRET");
  if (!tmnCode || !hashSecret) return null;
  return { tmnCode, hashSecret, payUrl: runtimeEnv("VNPAY_URL") || SANDBOX_URL };
}

const enc = (v: string) => encodeURIComponent(v).replace(/%20/g, "+");

/** The exact string VNPay signs: keys sorted, values encoded, joined with &. */
export function signData(params: Record<string, string>): string {
  return Object.keys(params)
    .filter((k) => params[k] !== "" && params[k] !== undefined && params[k] !== null)
    .sort()
    .map((k) => `${enc(k)}=${enc(params[k])}`)
    .join("&");
}

export async function hmacSha512(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const vnTime = (d: Date) => formatInTimeZone(d, "Asia/Ho_Chi_Minh", "yyyyMMddHHmmss");

export async function buildPaymentUrl(cfg: Config, args: CreatePaymentArgs): Promise<string> {
  const now = args.now ?? new Date();
  const params: Record<string, string> = {
    vnp_Version: "2.1.0",
    vnp_Command: "pay",
    vnp_TmnCode: cfg.tmnCode,
    vnp_Amount: String(Math.round(args.amount) * 100),
    vnp_CurrCode: "VND",
    vnp_TxnRef: args.txnRef,
    vnp_OrderInfo: args.orderInfo,
    vnp_OrderType: "other",
    vnp_Locale: args.locale === "en" ? "en" : "vn",
    vnp_ReturnUrl: args.returnUrl,
    vnp_IpAddr: args.ipAddr || "127.0.0.1",
    vnp_CreateDate: vnTime(now),
    ...(args.expiresAt ? { vnp_ExpireDate: vnTime(args.expiresAt) } : {}),
  };
  const data = signData(params);
  return `${cfg.payUrl}?${data}&vnp_SecureHash=${await hmacSha512(cfg.hashSecret, data)}`;
}

export async function verifyParams(hashSecret: string, params: URLSearchParams): Promise<CallbackResult> {
  const raw: Record<string, string> = {};
  for (const [k, v] of params) if (k.startsWith("vnp_")) raw[k] = v;
  const given = raw.vnp_SecureHash ?? "";
  const rest = Object.fromEntries(Object.entries(raw).filter(([k]) => k !== "vnp_SecureHash" && k !== "vnp_SecureHashType"));
  const expected = await hmacSha512(hashSecret, signData(rest));
  return {
    valid: given.length > 0 && given.toLowerCase() === expected,
    txnRef: rest.vnp_TxnRef ?? "",
    amount: Math.round(Number(rest.vnp_Amount ?? 0) / 100),
    success: rest.vnp_ResponseCode === "00" && (rest.vnp_TransactionStatus ?? "00") === "00",
    providerRef: rest.vnp_TransactionNo ?? null,
    raw,
  };
}

export const vnpay: PaymentProvider = {
  name: "VNPAY",
  configured: () => !!config(),
  async createPaymentUrl(args) {
    const cfg = config();
    if (!cfg) throw new Error("VNPay is not configured (VNPAY_TMN_CODE, VNPAY_HASH_SECRET)");
    return buildPaymentUrl(cfg, args);
  },
  async verifyCallback(params) {
    const cfg = config();
    if (!cfg) return { valid: false, txnRef: "", amount: 0, success: false, providerRef: null, raw: {} };
    return verifyParams(cfg.hashSecret, params);
  },
};
