"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";

/** Ask the API for a fresh gateway link and go there. */
export default function PayDepositButton({ code, className = "btn-primary" }: { code: string; className?: string }) {
  const t = useTranslations("booking");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function pay() {
    setBusy(true); setError(null);
    const res = await fetch(`/api/bookings/${code}/pay`, { method: "POST" });
    const data = (await res.json().catch(() => ({}))) as { payUrl?: string; error?: string };
    if (res.ok && data.payUrl) { window.location.href = data.payUrl; return; }
    setBusy(false);
    setError(data.error === "TOO_LATE" ? t("depositExpired") : t("errGeneric"));
  }
  return (
    <div>
      <button type="button" className={className} disabled={busy} onClick={pay}>{t("payDeposit")}</button>
      {error && <div className="mt-2 text-sm text-bad">{error}</div>}
    </div>
  );
}
