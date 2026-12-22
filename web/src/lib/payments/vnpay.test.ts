import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { buildPaymentUrl, hmacSha512, signData, verifyParams } from "./vnpay";

const cfg = { tmnCode: "DEMO1234", hashSecret: "SECRETKEYSECRETKEYSECRETKEY12345", payUrl: "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html" };

describe("vnpay", () => {
  it("signData sorts keys, encodes values with + for spaces, drops empty", () => {
    expect(signData({ vnp_b: "x y", vnp_a: "https://a.vn/r?x=1&y=2", vnp_c: "" })).toBe("vnp_a=https%3A%2F%2Fa.vn%2Fr%3Fx%3D1%26y%3D2&vnp_b=x+y");
  });

  it("Web Crypto HMAC-SHA512 matches node:crypto", async () => {
    const data = "vnp_Amount=10000000&vnp_Command=pay";
    expect(await hmacSha512(cfg.hashSecret, data)).toBe(createHmac("sha512", cfg.hashSecret).update(Buffer.from(data, "utf-8")).digest("hex"));
  });

  it("payment URL carries the expected params and a valid signature", async () => {
    const url = await buildPaymentUrl(cfg, {
      txnRef: "SPAABCD1x2y", amount: 135000, orderInfo: "Dat coc SPA-ABCD", returnUrl: "https://spa.vn/api/payments/vnpay/return", ipAddr: "1.2.3.4", locale: "vi",
      now: new Date("2027-01-04T03:00:00Z"), expiresAt: new Date("2027-01-04T03:15:00Z"),
    });
    const u = new URL(url);
    expect(u.searchParams.get("vnp_Amount")).toBe("13500000");
    expect(u.searchParams.get("vnp_CreateDate")).toBe("20270104100000");
    expect(u.searchParams.get("vnp_ExpireDate")).toBe("20270104101500");
    expect(u.searchParams.get("vnp_Locale")).toBe("vn");
    const r = await verifyParams(cfg.hashSecret, u.searchParams);
    expect(r.valid).toBe(true);
  });

  it("verifies a callback, reads amount/result, rejects tampering", async () => {
    const fields: Record<string, string> = {
      vnp_Amount: "13500000", vnp_BankCode: "NCB", vnp_OrderInfo: "Dat coc SPA-ABCD", vnp_PayDate: "20270104100500", vnp_ResponseCode: "00",
      vnp_TmnCode: cfg.tmnCode, vnp_TransactionNo: "14000001", vnp_TransactionStatus: "00", vnp_TxnRef: "SPAABCD1x2y",
    };
    const hash = createHmac("sha512", cfg.hashSecret).update(signData(fields)).digest("hex");
    const ok = await verifyParams(cfg.hashSecret, new URLSearchParams({ ...fields, vnp_SecureHashType: "HmacSHA512", vnp_SecureHash: hash }));
    expect(ok).toMatchObject({ valid: true, success: true, amount: 135000, txnRef: "SPAABCD1x2y", providerRef: "14000001" });

    const tampered = await verifyParams(cfg.hashSecret, new URLSearchParams({ ...fields, vnp_Amount: "100", vnp_SecureHash: hash }));
    expect(tampered.valid).toBe(false);

    const failedHash = createHmac("sha512", cfg.hashSecret).update(signData({ ...fields, vnp_ResponseCode: "24" })).digest("hex");
    const cancelled = await verifyParams(cfg.hashSecret, new URLSearchParams({ ...fields, vnp_ResponseCode: "24", vnp_SecureHash: failedHash }));
    expect(cancelled).toMatchObject({ valid: true, success: false });
  });
});
