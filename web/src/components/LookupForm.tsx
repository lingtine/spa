"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { formatDateLong, formatVND } from "@/lib/time";
import type { PublicBooking } from "@/lib/serialize";
import SlotPicker, { todayStr } from "./SlotPicker";
import PayDepositButton from "./PayDepositButton";

const MAX_RESCHEDULES = 2;

export default function LookupForm({ locale, hotline, maxAdvanceDays }: { locale: string; hotline: string; maxAdvanceDays?: number }) {
  const t = useTranslations("booking");
  const st = useTranslations("status");
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [booking, setBooking] = useState<PublicBooking | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [moving, setMoving] = useState(false);
  const [newDate, setNewDate] = useState(todayStr());
  const [newStart, setNewStart] = useState<string | null>(null);

  async function lookup(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null); setBooking(null);
    const res = await fetch(`/api/bookings/lookup?code=${encodeURIComponent(code)}&phone=${encodeURIComponent(phone)}`);
    setBusy(false);
    if (!res.ok) { setMsg(t("notFound")); return; }
    setBooking(((await res.json()) as { booking: PublicBooking }).booking);
  }
  async function cancel() {
    if (!booking) return;
    setBusy(true);
    const res = await fetch(`/api/bookings/${booking.code}/cancel`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone }) });
    const data = (await res.json()) as { booking: PublicBooking; error?: string };
    setBusy(false); setConfirming(false);
    if (res.ok) { setBooking(data.booking); setMsg(t("cancelled")); }
    else if (data.error === "TOO_LATE") setMsg(t("cancelTooLate", { phone: hotline }));
    else setMsg(t("errGeneric"));
  }
  async function reschedule() {
    if (!booking || !newStart) return;
    setBusy(true); setMsg(null);
    const res = await fetch(`/api/bookings/${booking.code}/reschedule`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone, date: newDate, startTime: newStart }) });
    const data = (await res.json()) as { booking: PublicBooking; error?: string };
    setBusy(false);
    if (res.ok) { setBooking(data.booking); setMoving(false); setNewStart(null); setMsg(t("rescheduled")); }
    else if (data.error === "TOO_LATE") setMsg(t("rescheduleTooLate", { phone: hotline }));
    else if (data.error === "RESCHEDULE_LIMIT") setMsg(t("rescheduleLimit", { phone: hotline }));
    else if (res.status === 409) { setMsg(t("errSlotTaken")); setNewStart(null); }
    else setMsg(t("errGeneric"));
  }
  const canCancel = booking && (booking.status === "PENDING" || booking.status === "CONFIRMED");
  const canMove = canCancel && booking.rescheduleCount < MAX_RESCHEDULES;
  return (
    <div>
      <h1 className="font-display text-3xl font-bold">{t("lookupTitle")}</h1>
      <p className="mt-2 text-muted">{t("lookupLede")}</p>
      <form onSubmit={lookup} className="card mt-6 grid max-w-lg gap-4 p-5">
        <div><label htmlFor="code" className="label">{t("code")}</label><input id="code" className="input uppercase" value={code} onChange={(e) => setCode(e.target.value)} placeholder="SPA-XXXX" required /></div>
        <div><label htmlFor="phone" className="label">{t("phone")}</label><input id="phone" className="input tabular" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} required /></div>
        <button className="btn-primary" disabled={busy}>{t("lookupBtn")}</button>
      </form>
      {msg && <div className="mt-4 rounded-xl bg-jade-soft px-4 py-3 text-sm">{msg}</div>}
      {booking && (
        <div className="card mt-4 p-5 text-sm">
          <div className="flex items-center justify-between"><div className="font-display text-xl font-bold text-jade">{booking.code}</div><span className={`chip-${booking.status.toLowerCase()}`}>{st(booking.status as "PENDING")}</span></div>
          <dl className="mt-3 grid gap-2">
            <div className="flex justify-between"><dt className="text-muted">{t("step1")}</dt><dd className="font-medium">{locale === "en" ? booking.service.nameEn : booking.service.nameVi}</dd></div>
            {booking.staff && <div className="flex justify-between"><dt className="text-muted">{t("staff")}</dt><dd className="font-medium">{booking.staff.name}</dd></div>}
            <div className="flex justify-between"><dt className="text-muted">{t("step2")}</dt><dd className="font-medium">{formatDateLong(booking.date, locale)} · {booking.startTime}</dd></div>
            {booking.depositAmount > 0 && <div className="flex justify-between"><dt className="text-muted">{t("deposit")}</dt><dd className="tabular font-medium">{formatVND(booking.depositAmount)} · {t(`payment.${booking.paymentStatus}` as "payment.NONE")}</dd></div>}
            <div className="flex justify-between"><dt className="text-muted">{t("estimate")}</dt><dd className="tabular font-bold">{formatVND(booking.service.price)}</dd></div>
          </dl>
          {booking.status === "PENDING" && booking.paymentStatus === "PENDING" && (!booking.expiresAt || new Date(booking.expiresAt) > new Date()) && <div className="mt-4"><PayDepositButton code={booking.code} /></div>}
          {canCancel && !confirming && !moving && (
            <div className="mt-4 flex flex-wrap gap-2">
              {canMove && <button type="button" className="btn-primary" onClick={() => { setMoving(true); setNewDate(booking.date < todayStr() ? todayStr() : booking.date); setNewStart(null); }}>{t("reschedule")}</button>}
              <button type="button" className="btn-danger" onClick={() => setConfirming(true)}>{t("cancelBooking")}</button>
            </div>
          )}
          {moving && (
            <div className="mt-4 border-t border-line pt-4">
              <SlotPicker serviceId={booking.serviceId} date={newDate} onDate={(d) => { setNewDate(d); setNewStart(null); }} start={newStart} onStart={setNewStart} locale={locale} maxAdvanceDays={maxAdvanceDays} />
              <div className="mt-4 flex gap-2">
                <button type="button" className="btn-primary" disabled={!newStart || busy} onClick={reschedule}>{t("rescheduleConfirm")}{newStart ? `: ${formatDateLong(newDate, locale)} · ${newStart}` : ""}</button>
                <button type="button" className="btn-ghost" onClick={() => setMoving(false)}>{t("keep")}</button>
              </div>
            </div>
          )}
          {canCancel && confirming && (
            <div className="mt-4 rounded-xl border border-bad/40 bg-bad/5 p-4">
              <p>{t("cancelConfirm")}</p>
              <div className="mt-3 flex gap-2"><button type="button" className="btn-danger" disabled={busy} onClick={cancel}>{t("cancelBooking")}</button><button type="button" className="btn-ghost" onClick={() => setConfirming(false)}>{t("keep")}</button></div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
