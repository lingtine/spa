"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import { formatVND, formatDateLong } from "@/lib/time";
import { toHHMM, toMin } from "@/lib/scheduling/engine";
import { depositValueFor } from "@/lib/payments/policy";
import { bookingErrorCode, isValidPhone, normalizePhone, weekdayOf } from "@/lib/client-format";
import { closedWeekdays as closedOf, type PublicSettings } from "@/lib/client-settings";
import SlotPicker, { addDaysStr, firstOpenDate, todayStr } from "./SlotPicker";
import StaffPicker, { type StaffOption } from "./StaffPicker";

type Addon = { id: string; name: string; price: number; durationMin: number };
type Svc = { id: string; slug: string; name: string; category: string; price: number; durationMin: number; addons: Addon[] };
type Form = { customerName: string; phone: string; email: string; note: string };
type FieldKey = keyof Form;
type ServerError = { step: number; text: string; call?: boolean };

const FORM_KEY = "sen-spa:booking-form";
const EMPTY_FORM: Form = { customerName: "", phone: "", email: "", note: "" };
const FIELD_IDS: Record<FieldKey, string> = { customerName: "name", phone: "phone", email: "email", note: "note" };
const FIELD_ORDER: FieldKey[] = ["customerName", "phone", "email", "note"];

/** Update the query string without a server round trip; `push` adds a history entry so Back returns to the previous step. */
function writeUrl(patch: Record<string, string | null>, push = false) {
  const qs = new URLSearchParams(window.location.search);
  for (const [k, v] of Object.entries(patch)) {
    if (v === null || v === "") qs.delete(k);
    else qs.set(k, v);
  }
  const url = `${window.location.pathname}${qs.size ? `?${qs}` : ""}`;
  if (push) window.history.pushState(null, "", url);
  else window.history.replaceState(null, "", url);
}

export default function BookingWizard({ services, locale, settings }: { services: Svc[]; locale: string; settings: PublicSettings }) {
  const t = useTranslations("booking");
  const c = useTranslations("common");
  const cat = useTranslations("category");
  const router = useRouter();
  const sp = useSearchParams();
  const { hotline, maxAdvanceDays, deposit } = settings;
  const closedWeekdays = useMemo(() => closedOf(settings.weekHours), [settings.weekHours]);
  const telHref = `tel:${hotline.replace(/[^\d+]/g, "")}`;

  // ---- Wizard state lives in the URL (step, service, date, time, staff) ----
  const today = todayStr();
  const service = useMemo(() => services.find((s) => s.slug === sp.get("service")) ?? null, [services, sp]);
  const date = useMemo(() => {
    const d = sp.get("date");
    const max = addDaysStr(today, maxAdvanceDays);
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= today && d <= max && !closedWeekdays.includes(weekdayOf(d))) return d;
    return firstOpenDate(closedWeekdays, maxAdvanceDays);
  }, [sp, today, maxAdvanceDays, closedWeekdays]);
  const start = sp.get("time");
  const staffId = sp.get("staff");
  // Add-ons (comma-separated ids in the URL), limited to what this service allows.
  const addons = useMemo(() => {
    const ids = (sp.get("addons") || "").split(",").filter(Boolean);
    return service ? service.addons.filter((a) => ids.includes(a.id)) : [];
  }, [sp, service]);
  const addonKey = addons.map((a) => a.id).join(",");
  const addonMin = addons.reduce((n, a) => n + a.durationMin, 0);
  const addonPrice = addons.reduce((n, a) => n + a.price, 0);
  const totalPrice = (service?.price ?? 0) + addonPrice;
  const toggleAddon = (id: string) => {
    const next = addons.some((a) => a.id === id) ? addons.filter((a) => a.id !== id) : [...addons, service!.addons.find((a) => a.id === id)!];
    // Longer slot: the chosen time may no longer fit.
    writeUrl({ addons: next.map((a) => a.id).join(",") || null, time: null });
  };
  const rawStep = Math.min(4, Math.max(1, Number(sp.get("step")) || (service ? 2 : 1)));

  // ---- Form fields live in sessionStorage ----
  const [form, setForm] = useState<Form>(EMPTY_FORM);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(FORM_KEY);
      if (saved) setForm({ ...EMPTY_FORM, ...(JSON.parse(saved) as Partial<Form>) });
    } catch { /* storage unavailable */ }
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    try { sessionStorage.setItem(FORM_KEY, JSON.stringify(form)); } catch { /* storage unavailable */ }
  }, [form, hydrated]);

  const [staffList, setStaffList] = useState<StaffOption[]>([]);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<ServerError | null>(null);

  const validateFields = useCallback((f: Form) => {
    const e: Partial<Record<FieldKey, string>> = {};
    if (f.customerName.trim().length < 2) e.customerName = t("errName");
    if (!isValidPhone(f.phone)) e.phone = t("errPhone");
    if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = t("errEmail");
    if (f.note.trim().length > 500) e.note = t("errNote");
    return e;
  }, [t]);

  // Effective step: never past what has been filled in.
  let step = rawStep;
  if (!service) step = 1;
  else if (step >= 3 && !start) step = 2;
  else if (step === 4 && hydrated && Object.keys(validateFields(form)).length > 0) step = 3;

  // A field to focus once it is rendered (it may be on the step we are moving to).
  const pendingField = useRef<FieldKey | null>(null);
  function focusField(key: FieldKey) {
    pendingField.current = key;
    requestAnimationFrame(() => {
      const el = pendingField.current && document.getElementById(FIELD_IDS[pendingField.current]);
      if (el) { el.focus(); pendingField.current = null; }
    });
  }

  function showFieldErrors(e: Partial<Record<FieldKey, string>>) {
    setErrors(e);
    const first = FIELD_ORDER.find((k) => e[k]);
    if (first) focusField(first);
  }

  function goStep(n: number, patch: Record<string, string | null> = {}, error: ServerError | null = null) {
    setServerError(error);
    writeUrl({ ...patch, step: String(n) }, n !== step);
  }

  // Scroll to top and move focus to the step heading whenever the step changes.
  const headingRef = useRef<HTMLHeadingElement>(null);
  const prevStep = useRef(step);
  useEffect(() => {
    if (prevStep.current === step) return;
    prevStep.current = step;
    window.scrollTo({ top: 0, behavior: "smooth" });
    const field = pendingField.current && document.getElementById(FIELD_IDS[pendingField.current]);
    if (field) { pendingField.current = null; field.focus({ preventScroll: true }); }
    else headingRef.current?.focus({ preventScroll: true });
    // Errors belong to the step they were raised on (also covers browser Back).
    setServerError((e) => (e && e.step !== step ? null : e));
  }, [step]);

  // Drop a therapist from the URL that does not do this service.
  function onStaffLoaded(list: StaffOption[]) {
    setStaffList(list);
    if (staffId && !list.some((s) => s.id === staffId)) writeUrl({ staff: null, time: null });
  }

  const depositAmount = service && deposit.mode !== "NONE" ? depositValueFor({ depositMode: deposit.mode, depositType: deposit.type, depositValue: deposit.value }, totalPrice) : 0;
  const depositAll = deposit.mode === "ALL" && depositAmount > 0;

  async function submit() {
    if (!service || !start) return;
    const fieldErrors = validateFields(form);
    if (Object.keys(fieldErrors).length) { goStep(3); showFieldErrors(fieldErrors); return; }
    setSubmitting(true); setServerError(null);
    const fail = (e: ServerError) => setServerError(e);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: service.id, ...(staffId ? { staffId } : {}), ...(addons.length ? { addonIds: addons.map((a) => a.id) } : {}), date, startTime: start,
          customerName: form.customerName.trim(), phone: normalizePhone(form.phone), email: form.email.trim(), note: form.note.trim(),
          locale, source: "WEB",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { booking?: { code: string }; payUrl?: string | null; error?: string; issues?: Record<string, string[]> };
      if (res.status === 201 && data.booking) {
        try { sessionStorage.removeItem(FORM_KEY); } catch { /* ignore */ }
        if (data.payUrl) { window.location.href = data.payUrl; return; }
        router.push(`/booking/success/${data.booking.code}`);
        return;
      }
      const code = res.status === 429 ? "rate_limited" : bookingErrorCode(data.error);
      switch (code) {
        case "SLOT_TAKEN":
        case "PAST":
          goStep(2, { time: null }, { step: 2, text: t(`err.${code}`) });
          break;
        case "TOO_FAR":
          goStep(2, { time: null }, { step: 2, text: t("err.TOO_FAR", { days: maxAdvanceDays }) });
          break;
        case "DAY_OFF":
          goStep(2, { time: null }, { step: 2, text: t("err.DAY_OFF") });
          break;
        case "ADDON_INVALID":
          goStep(2, { addons: null, time: null }, { step: 2, text: t("err.ADDON_INVALID") });
          break;
        case "SERVICE_NOT_FOUND":
          goStep(1, { service: null, time: null, staff: null }, { step: 1, text: t("err.SERVICE_NOT_FOUND") });
          break;
        case "BLOCKED":
          fail({ step: 4, text: t("err.BLOCKED", { phone: hotline }), call: true });
          break;
        case "rate_limited":
          fail({ step: 4, text: t("err.rate_limited") });
          break;
        case "validation": {
          const issues = data.issues || {};
          const e: Partial<Record<FieldKey, string>> = {};
          if (issues.customerName) e.customerName = t("errName");
          if (issues.phone) e.phone = t("errPhone");
          if (issues.email) e.email = t("errEmail");
          if (issues.note) e.note = t("errNote");
          if (Object.keys(e).length) { goStep(3, {}, { step: 3, text: t("err.validation") }); showFieldErrors(e); }
          else fail({ step: 4, text: t("err.generic", { phone: hotline }), call: true });
          break;
        }
        default:
          fail({ step: 4, text: t("err.generic", { phone: hotline }), call: true });
      }
    } catch {
      fail({ step: 4, text: t("err.generic", { phone: hotline }), call: true });
    } finally {
      setSubmitting(false);
    }
  }

  const steps = [t("step1"), t("step2"), t("step3"), t("step4")];
  const staffName = staffList.find((s) => s.id === staffId)?.name ?? t("anyStaff");
  const endTime = service && start ? toHHMM(toMin(start) + service.durationMin + addonMin) : null;
  const fieldProps = (key: FieldKey, hintId?: string) => ({
    id: FIELD_IDS[key],
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": [hintId, errors[key] ? `${FIELD_IDS[key]}-error` : null].filter(Boolean).join(" ") || undefined,
  });
  const fieldError = (key: FieldKey) => errors[key] && <div id={`${FIELD_IDS[key]}-error`} className="mt-1 text-xs text-bad">{errors[key]}</div>;
  const setField = (key: FieldKey, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const headingCls = "mt-3 text-lg font-semibold focus:outline-none";

  return (
    <div>
      <h1 className="font-display text-3xl font-bold">{t("title")}</h1>
      <ol className="mt-5 grid grid-cols-4 gap-2 text-xs font-medium">
        {steps.map((label, i) => (
          <li key={label} aria-current={i + 1 === step ? "step" : undefined}
            className={`border-t-4 pt-2 ${i + 1 <= step ? "border-jade text-jade" : "border-line text-muted"} ${i + 1 === step ? "font-bold" : ""}`}>
            {i + 1}. {label}
          </li>
        ))}
      </ol>

      {serverError && serverError.step === step && (
        <div role="alert" className="mt-4 rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">
          <p>{serverError.text}</p>
          {serverError.call && <a href={telHref} className="mt-2 inline-flex font-semibold underline">{c("call", { phone: hotline })}</a>}
        </div>
      )}

      {step === 1 && (
        <section className="mt-6">
          <h2 ref={headingRef} tabIndex={-1} className="text-lg font-semibold focus:outline-none">{t("pickService")}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {services.map((s) => (
              <button key={s.id} type="button" aria-pressed={service?.id === s.id}
                onClick={() => goStep(2, { service: s.slug, staff: service?.id === s.id ? staffId : null, time: service?.id === s.id ? start : null, addons: service?.id === s.id ? addonKey || null : null })}
                className={`card flex items-start justify-between gap-3 p-4 text-left transition hover:border-jade ${service?.id === s.id ? "border-jade ring-2 ring-jade/25" : ""}`}>
                <div>
                  <div className="text-xs text-muted">{cat.has(s.category) ? cat(s.category as "massage") : s.category}</div>
                  <div className="font-semibold">{s.name}</div>
                  <div className="text-xs text-muted">{c("minutes", { n: s.durationMin })}</div>
                </div>
                <div className="tabular font-bold text-jade">{formatVND(s.price)}</div>
              </button>
            ))}
          </div>
        </section>
      )}

      {step === 2 && service && (
        <section className="mt-6">
          <h2 ref={headingRef} tabIndex={-1} className="sr-only">{t("step2")}</h2>
          <button type="button" className="min-h-10 text-sm text-muted hover:text-jade" onClick={() => goStep(1)}>‹ {service.name} · {c("minutes", { n: service.durationMin })} · {formatVND(service.price)}</button>
          {service.addons.length > 0 && (
            <fieldset className="mt-4">
              <legend className="text-lg font-semibold">{t("addonsTitle")}</legend>
              <p className="mt-1 text-sm text-muted">{t("addonsHint")}</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {service.addons.map((a) => {
                  const on = addons.some((x) => x.id === a.id);
                  return (
                    <label key={a.id} className={`card flex cursor-pointer items-center gap-3 p-3 transition hover:border-jade ${on ? "border-jade bg-jade-soft/50 ring-2 ring-jade/20" : ""}`}>
                      <input type="checkbox" className="h-5 w-5 shrink-0 accent-jade" checked={on} onChange={() => toggleAddon(a.id)} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{a.name}</span>
                        <span className="block text-xs text-muted">+{c("minutes", { n: a.durationMin })}</span>
                      </span>
                      <span className="tabular text-sm font-bold text-jade">+{formatVND(a.price)}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}
          <div className="mt-3">
            <StaffPicker serviceId={service.id} value={staffId} onChange={(id) => writeUrl({ staff: id, time: null })} onLoaded={onStaffLoaded} />
            <SlotPicker serviceId={service.id} staffId={staffId} date={date} onDate={(d) => writeUrl({ date: d, time: null })} start={start}
              onStart={(s) => writeUrl({ time: s, date })} locale={locale} maxAdvanceDays={maxAdvanceDays} closedWeekdays={closedWeekdays} hotline={hotline} addons={addonKey || undefined} />
          </div>
          <div className="md:ml-[344px]">
            <div className="card mt-6 p-4 text-sm">
              <div className="font-semibold">{t("summary")}</div>
              <div className="mt-1 flex justify-between"><span>{service.name}</span><span className="tabular font-bold">{formatVND(service.price)}</span></div>
              {addons.map((a) => <div key={a.id} className="flex justify-between text-muted"><span>+ {a.name}</span><span className="tabular">{formatVND(a.price)}</span></div>)}
              {addons.length > 0 && <div className="mt-1 flex justify-between border-t border-line pt-1 font-semibold"><span>{t("total")} · {c("minutes", { n: service.durationMin + addonMin })}</span><span className="tabular text-jade">{formatVND(totalPrice)}</span></div>}
              <div className="text-muted">{formatDateLong(date, locale)}{start ? ` · ${start}–${endTime}` : ""}</div>
            </div>
            <button type="button" disabled={!start} onClick={() => goStep(3)} className="btn-primary mt-4 w-full sm:w-auto">{c("next")}: {t("step3")}</button>
          </div>
        </section>
      )}

      {step === 3 && service && start && (
        <section className="mt-6 max-w-lg">
          <button type="button" className="min-h-10 text-sm text-muted hover:text-jade" onClick={() => goStep(2)}>‹ {formatDateLong(date, locale)} · {start}</button>
          <h2 ref={headingRef} tabIndex={-1} className={headingCls}>{t("yourInfo")}</h2>
          <form className="mt-4 grid gap-4" noValidate onSubmit={(e) => {
            e.preventDefault();
            const fe = validateFields(form);
            if (Object.keys(fe).length) { showFieldErrors(fe); return; }
            setErrors({});
            setForm((f) => ({ ...f, phone: normalizePhone(f.phone) }));
            goStep(4);
          }}>
            <div>
              <label htmlFor="name" className="label">{t("name")} *</label>
              <input {...fieldProps("customerName")} className="input" value={form.customerName} maxLength={80} required
                onChange={(e) => setField("customerName", e.target.value)} autoComplete="name" />
              {fieldError("customerName")}
            </div>
            <div>
              <label htmlFor="phone" className="label">{t("phone")} *</label>
              <input {...fieldProps("phone", "phone-hint")} type="tel" className="input tabular" inputMode="tel" value={form.phone} maxLength={16} required
                onChange={(e) => setField("phone", e.target.value.replace(/[^\d+\s.\-]/g, ""))} onBlur={() => isValidPhone(form.phone) && setField("phone", normalizePhone(form.phone))}
                autoComplete="tel" placeholder="09xx xxx xxx" />
              <div id="phone-hint" className="mt-1 text-xs text-muted">{t("phoneHint")}</div>
              {fieldError("phone")}
            </div>
            <div>
              <label htmlFor="email" className="label">{t("email")}</label>
              <input {...fieldProps("email")} type="email" className="input" value={form.email} onChange={(e) => setField("email", e.target.value)} autoComplete="email" />
              {fieldError("email")}
            </div>
            <div>
              <label htmlFor="note" className="label">{t("note")}</label>
              <textarea {...fieldProps("note")} className="input" rows={3} maxLength={500} value={form.note} onChange={(e) => setField("note", e.target.value)} placeholder={t("notePlaceholder")} />
              {fieldError("note")}
            </div>
            <button type="submit" className="btn-primary">{c("next")}: {t("step4")}</button>
          </form>
        </section>
      )}

      {rawStep === 4 && !hydrated && service && start && <div className="mt-6 text-sm text-muted" role="status">{c("loading")}</div>}

      {step === 4 && hydrated && service && start && (
        <section className="mt-6 max-w-lg">
          <button type="button" className="min-h-10 text-sm text-muted hover:text-jade" onClick={() => goStep(3)}>‹ {c("back")}</button>
          <h2 ref={headingRef} tabIndex={-1} className={headingCls}>{t("summary")}</h2>
          <dl className="card mt-4 grid gap-3 p-5 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-muted">{t("step1")}</dt><dd className="text-right font-medium">{service.name}</dd></div>
            {addons.length > 0 && <div className="flex justify-between gap-4"><dt className="text-muted">{t("addonsLabel")}</dt><dd className="text-right font-medium">{addons.map((a) => <div key={a.id}>{a.name} · {formatVND(a.price)}</div>)}</dd></div>}
            <div className="flex justify-between gap-4"><dt className="text-muted">{addons.length ? t("totalDuration") : c("duration")}</dt><dd className="text-right font-medium">{c("minutes", { n: service.durationMin + addonMin })}</dd></div>
            {staffList.length > 0 && <div className="flex justify-between gap-4"><dt className="text-muted">{t("staff")}</dt><dd className="text-right font-medium">{staffName}</dd></div>}
            <div className="flex justify-between gap-4"><dt className="text-muted">{t("step2")}</dt><dd className="text-right font-medium">{formatDateLong(date, locale)} · {start}–{endTime}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">{t("name")}</dt><dd className="text-right font-medium">{form.customerName}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">{t("phone")}</dt><dd className="tabular text-right font-medium">{normalizePhone(form.phone)}</dd></div>
            {form.email.trim() && <div className="flex justify-between gap-4"><dt className="text-muted">{t("emailLabel")}</dt><dd className="break-all text-right font-medium">{form.email.trim()}</dd></div>}
            {form.note.trim() && <div className="flex justify-between gap-4"><dt className="text-muted">{t("note")}</dt><dd className="text-right">{form.note}</dd></div>}
            <div className="flex justify-between gap-4 border-t border-line pt-3"><dt className="font-semibold">{t("estimate")}</dt><dd className="tabular text-lg font-bold text-jade">{formatVND(totalPrice)}</dd></div>
            {depositAll && <div className="flex justify-between gap-4"><dt className="text-muted">{t("deposit")}</dt><dd className="tabular text-right font-semibold">{formatVND(depositAmount)}</dd></div>}
          </dl>
          {depositAll && <p className="mt-3 rounded-xl border border-warn/40 bg-warn/10 px-4 py-3 text-sm">{t("depositNotice", { amount: formatVND(depositAmount), min: deposit.expireMin })}</p>}
          {deposit.mode === "NO_SHOW" && depositAmount > 0 && <p className="mt-3 rounded-xl bg-jade-soft px-4 py-3 text-sm">{t("depositMayApply", { amount: formatVND(depositAmount) })}</p>}
          <p className="mt-3 text-xs text-muted">{t("agree")}</p>
          <button type="button" onClick={submit} disabled={submitting} className="btn-primary mt-4 w-full">{submitting ? t("submitting") : depositAll ? t("submitDeposit") : t("submit")}</button>
          <p className="mt-3 text-center text-xs text-muted">{c("hotline")} <a href={telHref} className="font-medium text-jade">{hotline}</a></p>
        </section>
      )}
    </div>
  );
}
