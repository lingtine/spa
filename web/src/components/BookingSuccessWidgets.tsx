"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { buildIcs, googleCalendarUrl } from "@/lib/client-format";
import PayDepositButton from "./PayDepositButton";

/** After VNPay says "ok" but the booking is not marked paid yet: refresh every 3s for ~30s. */
export function PaymentConfirming({ hotline }: { hotline: string }) {
  const t = useTranslations("booking");
  const router = useRouter();
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    let n = 0;
    const id = setInterval(() => {
      n++;
      if (n > 10) { clearInterval(id); setTimedOut(true); return; }
      router.refresh();
    }, 3000);
    return () => clearInterval(id);
  }, [router]);
  return (
    <div role="status" aria-live="polite" className="mt-4 rounded-xl bg-jade-soft px-4 py-3 text-sm">
      {timedOut ? (
        <p>{t("paymentStillPending", { phone: hotline })} <a href={`tel:${hotline.replace(/[^\d+]/g, "")}`} className="font-semibold text-jade underline">{hotline}</a></p>
      ) : (
        <p className="flex items-center justify-center gap-2">
          <span aria-hidden="true" className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-jade border-t-transparent" />
          {t("paymentConfirmingLede")}
        </p>
      )}
    </div>
  );
}

function remaining(expiresAt: string) {
  return Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
}

/** Deposit hold: live countdown and pay button; flips to the expired state at zero. */
export function DepositHold({ code, expiresAt, rebookHref }: { code: string; expiresAt: string; rebookHref: string }) {
  const t = useTranslations("booking");
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    setLeft(remaining(expiresAt));
    const id = setInterval(() => {
      const r = remaining(expiresAt);
      setLeft(r);
      if (r <= 0) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  if (left === 0) {
    return (
      <div role="alert" className="mt-4 rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">
        <p>{t("depositExpired")}</p>
        <Link href={rebookHref} className="btn-primary mt-3">{t("rebook")}</Link>
      </div>
    );
  }
  const mm = left === null ? "--" : String(Math.floor(left / 60)).padStart(2, "0");
  const ss = left === null ? "--" : String(left % 60).padStart(2, "0");
  return (
    <div className="mt-4 flex flex-col items-center gap-3">
      <div className="chip-pending tabular px-3 py-1 text-sm">
        <span aria-hidden="true">⏱ </span>{t("holdCountdown", { time: `${mm}:${ss}` })}
      </div>
      {/* Screen readers get the minute only, not a per-second update. */}
      <span className="sr-only" aria-live="polite">{left !== null && left % 60 === 0 ? t("holdCountdown", { time: `${mm}:${ss}` }) : ""}</span>
      <PayDepositButton code={code} />
    </div>
  );
}

export function CopyCodeButton({ code, className = "btn-ghost mt-2 min-h-10 border border-line px-4 py-1.5 text-xs" }: { code: string; className?: string }) {
  const t = useTranslations("booking");
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const el = document.createElement("textarea");
      el.value = code; document.body.appendChild(el); el.select();
      try { document.execCommand("copy"); } finally { el.remove(); }
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <button type="button" onClick={copy} className={className}>
      <span aria-live="polite">{copied ? `✓ ${t("copied")}` : t("copyCode")}</span>
    </button>
  );
}

type CalEvent = { code: string; title: string; date: string; startTime: string; endTime: string; location: string; description: string };

export function AddToCalendar(e: CalEvent) {
  const t = useTranslations("booking");
  function downloadIcs() {
    const ics = buildIcs({ uid: `${e.code}@sen-spa`, ...e });
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = `${e.code}.ics`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="mt-4 border-t border-line pt-4 text-left">
      <div className="text-sm font-semibold">{t("addToCalendar")}</div>
      <div className="mt-2 flex flex-wrap gap-2">
        <a href={googleCalendarUrl(e)} target="_blank" rel="noopener noreferrer" className="btn-outline min-h-10 px-4 py-1.5 text-xs">{t("googleCalendar")}</a>
        <button type="button" onClick={downloadIcs} className="btn-outline min-h-10 px-4 py-1.5 text-xs">{t("downloadIcs")}</button>
      </div>
    </div>
  );
}
