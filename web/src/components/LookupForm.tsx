"use client";
import { useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { formatDateLong, formatVND } from "@/lib/time";
import type { PublicBooking } from "@/lib/serialize";
import { bookingErrorCode, formatSpaDate, formatSpaTime, isValidPhone, normalizeCode, normalizePhone } from "@/lib/client-format";
import { closedWeekdays as closedOf, type PublicSettings } from "@/lib/client-settings";
import SlotPicker, { firstOpenDate } from "./SlotPicker";
import PayDepositButton from "./PayDepositButton";

type Msg = { kind: "ok" | "error" | "warn"; text: string; call?: boolean };

export default function LookupForm({ locale, settings, initialCode = "", paymentInvalid = false }: {
  locale: string; settings: PublicSettings; initialCode?: string; paymentInvalid?: boolean;
}) {
  const t = useTranslations("booking");
  const c = useTranslations("common");
  const st = useTranslations("status");
  const { hotline, maxAdvanceDays, maxReschedules, cancelLeadMin } = settings;
  const closedWeekdays = useMemo(() => closedOf(settings.weekHours), [settings.weekHours]);
  const telHref = `tel:${hotline.replace(/[^\d+]/g, "")}`;

  const [code, setCode] = useState(initialCode ? normalizeCode(initialCode) : "");
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [usedPhone, setUsedPhone] = useState("");
  const [booking, setBooking] = useState<PublicBooking | null>(null);
  const [msg, setMsg] = useState<Msg | null>(paymentInvalid ? { kind: "warn", text: t("paymentInvalid", { phone: hotline }), call: true } : null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [moving, setMoving] = useState(false);
  const [newDate, setNewDate] = useState(firstOpenDate(closedWeekdays, maxAdvanceDays));
  const [newStart, setNewStart] = useState<string | null>(null);
  const [keepStaff, setKeepStaff] = useState(true);
  const phoneRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  /** Message for a booking API error code (cancel / reschedule / lookup). */
  function errorMsg(status: number, error: unknown): Msg {
    const code = status === 429 ? "rate_limited" : bookingErrorCode(error);
    switch (code) {
      case "TOO_LATE": case "RESCHEDULE_LIMIT": case "BLOCKED":
        return { kind: "error", text: t(`err.${code}`, { phone: hotline }), call: true };
      case "TOO_FAR":
        return { kind: "error", text: t("err.TOO_FAR", { days: maxAdvanceDays }) };
      case "SLOT_TAKEN": case "PAST": case "DAY_OFF": case "INVALID_STATE": case "rate_limited": case "NOT_FOUND": case "SERVICE_NOT_FOUND":
        return { kind: "error", text: t(`err.${code}`) };
      default:
        return { kind: "error", text: t("err.generic", { phone: hotline }), call: true };
    }
  }

  async function fetchBooking(codeValue: string, phoneValue: string) {
    const res = await fetch(`/api/bookings/lookup?code=${encodeURIComponent(codeValue)}&phone=${encodeURIComponent(phoneValue)}`);
    const data = (await res.json().catch(() => ({}))) as { booking?: PublicBooking; error?: string };
    return { res, data };
  }

  async function lookup(e: React.FormEvent) {
    e.preventDefault();
    const normalizedCode = normalizeCode(code);
    if (!normalizedCode) { codeRef.current?.focus(); return; }
    if (!isValidPhone(phone)) { setPhoneError(t("errPhone")); phoneRef.current?.focus(); return; }
    const p = normalizePhone(phone);
    setCode(normalizedCode); setPhone(p); setPhoneError(null);
    setBusy(true); setMsg(null); setBooking(null); setMoving(false); setConfirming(false);
    try {
      const { res, data } = await fetchBooking(normalizedCode, p);
      if (res.ok && data.booking) { setBooking(data.booking); setUsedPhone(p); }
      else if (res.status === 404 || res.status === 400) setMsg({ kind: "error", text: t("notFound") });
      else setMsg(errorMsg(res.status, data.error));
    } catch {
      setMsg(errorMsg(0, null));
    } finally {
      setBusy(false);
    }
  }

  /** Reload the booking after a conflicting state change, keeping the current message. */
  async function refresh(b: PublicBooking) {
    try {
      const { res, data } = await fetchBooking(b.code, usedPhone);
      if (res.ok && data.booking) setBooking(data.booking);
    } catch { /* keep what we have */ }
  }

  async function cancel() {
    if (!booking) return;
    setBusy(true); setMsg(null);
    try {
      const res = await fetch(`/api/bookings/${booking.code}/cancel`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone: usedPhone }) });
      const data = (await res.json().catch(() => ({}))) as { booking?: PublicBooking; error?: string };
      if (res.ok && data.booking) { setBooking(data.booking); setMsg({ kind: "ok", text: t("cancelled") }); }
      else { setMsg(errorMsg(res.status, data.error)); if (data.error === "INVALID_STATE") void refresh(booking); }
    } catch {
      setMsg(errorMsg(0, null));
    } finally {
      setBusy(false); setConfirming(false);
    }
  }

  async function reschedule() {
    if (!booking || !newStart) return;
    setBusy(true); setMsg(null);
    const before = booking.staff?.id ?? null;
    try {
      const res = await fetch(`/api/bookings/${booking.code}/reschedule`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: usedPhone, date: newDate, startTime: newStart, ...(keepStaff && before ? { staffId: before } : {}) }),
      });
      const data = (await res.json().catch(() => ({}))) as { booking?: PublicBooking; error?: string };
      if (res.ok && data.booking) {
        const after = data.booking.staff;
        setBooking(data.booking); setMoving(false); setNewStart(null);
        setMsg({ kind: "ok", text: [t("rescheduled"), after && after.id !== before ? t("staffChanged", { name: after.name }) : null].filter(Boolean).join(" ") });
      } else {
        setMsg(errorMsg(res.status, data.error));
        if (data.error === "SLOT_TAKEN" || data.error === "PAST") setNewStart(null);
        if (data.error === "INVALID_STATE" || data.error === "RESCHEDULE_LIMIT") { setMoving(false); void refresh(booking); }
      }
    } catch {
      setMsg(errorMsg(0, null));
    } finally {
      setBusy(false);
    }
  }

  const active = booking && (booking.status === "PENDING" || booking.status === "CONFIRMED");
  const cutoff = booking ? new Date(new Date(`${booking.date}T${booking.startTime}:00+07:00`).getTime() - cancelLeadMin * 60_000) : null;
  const cutoffPassed = !!cutoff && cutoff.getTime() <= Date.now();
  const canSelfServe = active && !cutoffPassed;
  const reschedulesLeft = booking ? Math.max(0, maxReschedules - booking.rescheduleCount) : 0;
  const canMove = canSelfServe && reschedulesLeft > 0;
  const msgCls = msg?.kind === "ok" ? "border-ok/40 bg-ok/10 text-ok-ink" : msg?.kind === "warn" ? "border-warn/40 bg-warn/10 text-ink" : "border-bad/40 bg-bad/10 text-bad";
  const staffForPicker = moving && booking?.staff && keepStaff ? booking.staff.id : null;

  return (
    <div>
      <h1 className="font-display text-3xl font-bold">{t("lookupTitle")}</h1>
      <p className="mt-2 text-muted">{t("lookupLede")}</p>
      <form onSubmit={lookup} noValidate className="card mt-6 grid max-w-lg gap-4 p-5">
        <div>
          <label htmlFor="code" className="label">{t("code")}</label>
          <input ref={codeRef} id="code" className="input uppercase" value={code} onChange={(e) => setCode(e.target.value)} placeholder="SPA-XXXXXX"
            aria-describedby="code-hint" autoComplete="off" autoCapitalize="characters" spellCheck={false} required />
          <div id="code-hint" className="mt-1 text-xs text-muted">{t("codeHint")}</div>
        </div>
        <div>
          <label htmlFor="phone" className="label">{t("phone")}</label>
          <input ref={phoneRef} id="phone" type="tel" className="input tabular" inputMode="tel" autoComplete="tel" maxLength={16} value={phone} required
            onChange={(e) => { setPhone(e.target.value.replace(/[^\d+\s.\-]/g, "")); if (phoneError) setPhoneError(null); }}
            aria-invalid={phoneError ? true : undefined} aria-describedby={phoneError ? "phone-error" : undefined} />
          {phoneError && <div id="phone-error" className="mt-1 text-xs text-bad">{phoneError}</div>}
        </div>
        <button className="btn-primary" disabled={busy}>{busy && !booking ? c("loading") : t("lookupBtn")}</button>
      </form>

      {msg && (
        <div role={msg.kind === "ok" ? "status" : "alert"} className={`mt-4 max-w-lg rounded-xl border px-4 py-3 text-sm ${msgCls}`}>
          <p>{msg.kind === "ok" ? "✓ " : ""}{msg.text}</p>
          {msg.call && <a href={telHref} className="mt-2 inline-flex font-semibold underline">{c("call", { phone: hotline })}</a>}
        </div>
      )}

      {booking && (
        <div className="card mt-4 p-5 text-sm">
          <div className="flex items-center justify-between gap-3"><div className="font-display text-xl font-bold text-jade">{booking.code}</div><span className={`chip-${booking.status.toLowerCase()}`}>{st(booking.status as "PENDING")}</span></div>
          <dl className="mt-3 grid gap-2">
            <div className="flex justify-between gap-4"><dt className="text-muted">{t("step1")}</dt><dd className="text-right font-medium">{locale === "en" ? booking.service.nameEn : booking.service.nameVi}</dd></div>
            {booking.staff && <div className="flex justify-between gap-4"><dt className="text-muted">{t("staff")}</dt><dd className="text-right font-medium">{booking.staff.name}</dd></div>}
            <div className="flex justify-between gap-4"><dt className="text-muted">{t("step2")}</dt><dd className="text-right font-medium">{formatDateLong(booking.date, locale)} · {booking.startTime}–{booking.endTime}</dd></div>
            {booking.depositAmount > 0 && <div className="flex justify-between gap-4"><dt className="text-muted">{t("deposit")}</dt><dd className="tabular text-right font-medium">{formatVND(booking.depositAmount)} · {t(`payment.${booking.paymentStatus}` as "payment.NONE")}</dd></div>}
            <div className="flex justify-between gap-4"><dt className="text-muted">{t("estimate")}</dt><dd className="tabular font-bold">{formatVND(booking.service.price)}</dd></div>
          </dl>

          {booking.status === "PENDING" && booking.paymentStatus === "PENDING" && (!booking.expiresAt || new Date(booking.expiresAt) > new Date()) && <div className="mt-4"><PayDepositButton code={booking.code} /></div>}

          {active && cutoff && (
            <div className="mt-4 rounded-xl bg-jade-soft px-4 py-3 text-sm">
              {cutoffPassed ? (
                <>
                  <p>{t("selfServicePassed", { phone: hotline })}</p>
                  <a href={telHref} className="mt-1 inline-flex font-semibold text-jade underline">{c("call", { phone: hotline })}</a>
                </>
              ) : (
                <p>
                  {reschedulesLeft > 0 ? `${t("reschedulesLeft", { n: reschedulesLeft })} · ` : ""}
                  {t("selfServiceUntil", { time: formatSpaTime(cutoff, locale), date: formatSpaDate(cutoff, locale) })}
                </p>
              )}
              {canSelfServe && reschedulesLeft === 0 && (
                <p className="mt-1">{t("err.RESCHEDULE_LIMIT", { phone: hotline })} <a href={telHref} className="font-semibold text-jade underline">{hotline}</a></p>
              )}
            </div>
          )}

          {canSelfServe && !confirming && !moving && (
            <div className="mt-4 flex flex-wrap gap-2">
              {canMove && (
                <button type="button" className="btn-primary" onClick={() => {
                  setMoving(true); setMsg(null); setKeepStaff(true); setNewStart(null);
                  setNewDate(firstOpenDate(closedWeekdays, maxAdvanceDays, booking.date));
                }}>{t("reschedule")}</button>
              )}
              <button type="button" className="btn-danger" onClick={() => { setConfirming(true); setMsg(null); }}>{t("cancelBooking")}</button>
            </div>
          )}

          {moving && canMove && (
            <div className="mt-4 border-t border-line pt-4">
              {booking.staff && (
                <div className="mb-4">
                  <div className="text-sm font-semibold">{t("rescheduleStaff")}</div>
                  <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={t("rescheduleStaff")}>
                    {[{ v: true, label: t("keepStaff", { name: booking.staff.name }) }, { v: false, label: t("anyStaff") }].map((o) => (
                      <button key={String(o.v)} type="button" aria-pressed={keepStaff === o.v} onClick={() => { setKeepStaff(o.v); setNewStart(null); }}
                        className={`min-h-10 rounded-full border px-4 py-2 text-sm font-medium transition ${keepStaff === o.v ? "border-jade bg-jade text-white" : "border-line bg-white hover:border-jade"}`}>
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <SlotPicker serviceId={booking.serviceId} staffId={staffForPicker} date={newDate} onDate={(d) => { setNewDate(d); setNewStart(null); }} start={newStart} onStart={setNewStart}
                locale={locale} maxAdvanceDays={maxAdvanceDays} closedWeekdays={closedWeekdays} hotline={hotline} />
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" className="btn-primary" disabled={!newStart || busy} onClick={reschedule}>{t("rescheduleConfirm")}{newStart ? `: ${formatDateLong(newDate, locale)} · ${newStart}` : ""}</button>
                <button type="button" className="btn-ghost" onClick={() => setMoving(false)}>{c("back")}</button>
              </div>
            </div>
          )}

          {canSelfServe && confirming && (
            <div className="mt-4 rounded-xl border border-bad/40 bg-bad/5 p-4" role="alertdialog" aria-labelledby="cancel-q">
              <p id="cancel-q">{t("cancelConfirm")}</p>
              {booking.paymentStatus === "PAID" && booking.depositAmount > 0 && <p className="mt-2 font-medium">{t("cancelConfirmPaid", { amount: formatVND(booking.depositAmount) })}</p>}
              <div className="mt-3 flex gap-2">
                <button type="button" className="btn-danger" disabled={busy} onClick={cancel}>{t("cancelBooking")}</button>
                <button type="button" className="btn-ghost" autoFocus onClick={() => setConfirming(false)}>{t("keep")}</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
