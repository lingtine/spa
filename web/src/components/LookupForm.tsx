"use client";
import { useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { formatDateLong, formatVND } from "@/lib/time";
import type { PublicBooking } from "@/lib/serialize";
import { bookingErrorCode, formatSpaDate, formatSpaTime, isValidPhone, normalizeCode, normalizePhone } from "@/lib/client-format";
import { closedWeekdays as closedOf, type PublicSettings } from "@/lib/client-settings";
import SlotPicker, { firstOpenDate } from "./SlotPicker";
import PayDepositButton from "./PayDepositButton";
import { CopyCodeButton } from "./BookingSuccessWidgets";
import { Link } from "@/i18n/navigation";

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

  const svcName = booking ? (locale === "en" ? booking.service.nameEn : booking.service.nameVi) : "";
  const resetLookup = () => { setBooking(null); setMsg(null); setMoving(false); setConfirming(false); setTimeout(() => codeRef.current?.focus(), 0); };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
      <div className="min-w-0">
        <div className="rise">
          <h1 className="font-display text-3xl font-bold md:text-4xl">{t("lookupTitle")}</h1>
          <p className="mt-2 text-muted">{t("lookupLede")}</p>
        </div>

        {booking ? (
          /* Found: the form collapses into a compact bar so the booking takes the stage. */
          <div className="card mt-6 flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm animate-page-in">
            <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
              <span className="text-muted">{t("code")}: <b className="tabular text-ink">{booking.code}</b></span>
              <span className="text-muted">{t("phone")}: <b className="tabular text-ink">{usedPhone}</b></span>
            </div>
            <button type="button" className="btn-ghost min-h-10 border border-line px-4 py-1.5 text-xs" onClick={resetLookup}>{t("lookupAnother")}</button>
          </div>
        ) : (
          <form onSubmit={lookup} noValidate className="card mt-6 grid gap-5 p-5 sm:p-6">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="code" className="label">{t("code")}</label>
                <input ref={codeRef} id="code" className="input tabular uppercase" value={code} onChange={(e) => setCode(e.target.value)} placeholder="SPA-XXXXXX"
                  aria-describedby="code-hint" autoComplete="off" autoCapitalize="characters" spellCheck={false} required autoFocus={!initialCode} />
                <div id="code-hint" className="mt-1.5 text-xs text-muted">{t("codeHint")}</div>
              </div>
              <div>
                <label htmlFor="phone" className="label">{t("phone")}</label>
                <input ref={phoneRef} id="phone" type="tel" className="input tabular" inputMode="tel" autoComplete="tel" maxLength={16} value={phone} required placeholder="09xx xxx xxx"
                  autoFocus={!!initialCode}
                  onChange={(e) => { setPhone(e.target.value.replace(/[^\d+\s.\-]/g, "")); if (phoneError) setPhoneError(null); }}
                  aria-invalid={phoneError ? true : undefined} aria-describedby={phoneError ? "phone-error" : undefined} />
                {phoneError && <div id="phone-error" className="mt-1.5 text-xs text-bad">{phoneError}</div>}
              </div>
            </div>
            <button className="btn-primary py-3 text-base sm:justify-self-start sm:px-10" disabled={busy}>
              {busy ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />{t("lookingUp")}</> : t("lookupBtn")}
            </button>
          </form>
        )}

        {msg && (
          <div role={msg.kind === "ok" ? "status" : "alert"} className={`mt-4 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm animate-page-in ${msgCls}`}>
            <span aria-hidden="true" className="mt-px font-bold">{msg.kind === "ok" ? "✓" : "!"}</span>
            <div>
              <p>{msg.text}</p>
              {msg.call && <a href={telHref} className="mt-1 inline-flex font-semibold underline">{c("call", { phone: hotline })}</a>}
            </div>
          </div>
        )}

        {booking && (
          <section className="card mt-4 overflow-hidden animate-page-in" aria-labelledby="booking-title">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-jade-soft/60 px-5 py-4">
              <div>
                <h2 id="booking-title" className="text-xs font-semibold uppercase tracking-wider text-muted">{t("resultTitle")}</h2>
                <div className="tabular text-2xl font-bold tracking-wide text-jade">{booking.code}</div>
              </div>
              <div className="flex items-center gap-2">
                <CopyCodeButton code={booking.code} className="btn-ghost min-h-9 border border-line bg-paper px-3 py-1 text-xs" />
                <span className={`chip-${booking.status.toLowerCase()} px-3 py-1 text-sm`}>{st(booking.status as "PENDING")}</span>
              </div>
            </div>

            <dl className="grid gap-px bg-line sm:grid-cols-2">
              <Info label={t("step1")} value={svcName} icon="✿" />
              <Info label={t("step2")} value={`${formatDateLong(booking.date, locale)} · ${booking.startTime}–${booking.endTime}`} icon="◷" />
              {booking.staff && <Info label={t("staff")} value={booking.staff.name} icon="☺" />}
              {booking.depositAmount > 0 && <Info label={t("deposit")} value={`${formatVND(booking.depositAmount)} · ${t(`payment.${booking.paymentStatus}` as "payment.NONE")}`} icon="₫" />}
              {booking.addons.length > 0 && <Info label={t("addonsLabel")} value={booking.addons.map((a) => `${locale === "en" ? a.nameEn : a.nameVi} (${formatVND(a.price)})`).join(", ")} icon="+" />}
              {booking.package && <Info label={t("courseLabel")} value={`${locale === "en" ? booking.package.nameEn : booking.package.nameVi} · ${t("coursePrepaid")}`} icon="★" wide />}
              <Info label={t("estimate")} value={formatVND(booking.totalPrice)} icon="Σ" strong wide={(2 + (booking.staff ? 1 : 0) + (booking.depositAmount > 0 ? 1 : 0) + (booking.addons.length > 0 ? 1 : 0)) % 2 === 0} />
            </dl>

            <div className="p-5">
              {booking.status === "PENDING" && booking.paymentStatus === "PENDING" && (!booking.expiresAt || new Date(booking.expiresAt) > new Date()) && <div className="mb-4"><PayDepositButton code={booking.code} /></div>}

              {active && cutoff && (
                <div className="rounded-xl bg-jade-soft px-4 py-3 text-sm">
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
                <div className="mt-4 border-t border-line pt-4 animate-page-in">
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
                  <SlotPicker serviceId={booking.serviceId} extraMin={booking.addons.reduce((n, a) => n + a.durationMin, 0) || undefined} staffId={staffForPicker} date={newDate} onDate={(d) => { setNewDate(d); setNewStart(null); }} start={newStart} onStart={setNewStart}
                    locale={locale} maxAdvanceDays={maxAdvanceDays} closedWeekdays={closedWeekdays} hotline={hotline} />
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" className="btn-primary" disabled={!newStart || busy} onClick={reschedule}>{t("rescheduleConfirm")}{newStart ? `: ${formatDateLong(newDate, locale)} · ${newStart}` : ""}</button>
                    <button type="button" className="btn-ghost" onClick={() => setMoving(false)}>{c("back")}</button>
                  </div>
                </div>
              )}

              {canSelfServe && confirming && (
                <div className="mt-4 rounded-xl border border-bad/40 bg-bad/5 p-4 animate-page-in" role="alertdialog" aria-labelledby="cancel-q">
                  <p id="cancel-q">{t("cancelConfirm")}</p>
                  {booking.paymentStatus === "PAID" && booking.depositAmount > 0 && <p className="mt-2 font-medium">{t("cancelConfirmPaid", { amount: formatVND(booking.depositAmount) })}</p>}
                  <div className="mt-3 flex gap-2">
                    <button type="button" className="btn-danger" disabled={busy} onClick={cancel}>{t("cancelBooking")}</button>
                    <button type="button" className="btn-ghost" autoFocus onClick={() => setConfirming(false)}>{t("keep")}</button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}
      </div>

      {/* Help: where the code is, what to do without it, or book instead. */}
      <aside className="card p-5 text-sm lg:sticky lg:top-24 lg:mt-[6rem]" aria-labelledby="help-title">
        <h2 id="help-title" className="font-display text-lg font-bold">{t("helpTitle")}</h2>
        <ul className="mt-4 grid gap-4">
          <HelpItem title={t("helpWhere")} text={t("helpWhereText")} />
          <HelpItem title={t("helpForgot")} text={t("helpForgotText")}>
            <a href={telHref} className="mt-1 inline-flex font-semibold text-jade hover:underline">{c("call", { phone: hotline })}</a>
          </HelpItem>
          <HelpItem title={t("helpNew")} text={t("helpNewText")}>
            <Link href="/booking" className="btn-outline mt-2 min-h-9 px-4 py-1.5 text-xs">{c("bookNow")}</Link>
          </HelpItem>
        </ul>
      </aside>
    </div>
  );
}

function Info({ label, value, icon, strong = false, wide = false }: { label: string; value: string; icon: string; strong?: boolean; wide?: boolean }) {
  return (
    <div className={`flex items-start gap-3 bg-paper px-5 py-4 ${wide ? "sm:col-span-2" : ""}`}>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-jade-soft text-sm text-jade" aria-hidden="true">{icon}</span>
      <div className="min-w-0">
        <dt className="text-xs text-muted">{label}</dt>
        <dd className={`mt-0.5 ${strong ? "tabular text-base font-bold text-jade" : "font-medium"}`}>{value}</dd>
      </div>
    </div>
  );
}

function HelpItem({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <li className="border-l-2 border-jade/30 pl-3">
      <div className="font-semibold">{title}</div>
      <p className="mt-0.5 text-muted">{text}</p>
      {children}
    </li>
  );
}
