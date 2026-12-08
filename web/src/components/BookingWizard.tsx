"use client";
import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { formatVND, formatDateLong } from "@/lib/time";
import Calendar from "./Calendar";

type Svc = { id: string; slug: string; name: string; category: string; price: number; durationMin: number };
type Slot = { start: string; end: string; available: boolean; remaining: number };

function todayStr() {
  const d = new Date(Date.now() + 7 * 3600_000);
  return d.toISOString().slice(0, 10);
}

export default function BookingWizard({ services, initialServiceId, locale, hotline }: { services: Svc[]; initialServiceId: string | null; locale: string; hotline: string }) {
  const t = useTranslations("booking");
  const c = useTranslations("common");
  const cat = useTranslations("category");
  const router = useRouter();

  const [step, setStep] = useState(initialServiceId ? 2 : 1);
  const [serviceId, setServiceId] = useState<string | null>(initialServiceId);
  const [date, setDate] = useState(todayStr());
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [closed, setClosed] = useState(false);
  const [start, setStart] = useState<string | null>(null);
  const [form, setForm] = useState({ customerName: "", phone: "", email: "", note: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const service = useMemo(() => services.find((s) => s.id === serviceId) || null, [services, serviceId]);

  useEffect(() => {
    if (!serviceId || step !== 2) return;
    let alive = true;
    setSlots(null);
    fetch(`/api/availability?date=${date}&serviceId=${serviceId}`)
      .then((r) => r.json() as Promise<{ slots?: Slot[]; closed?: boolean }>)
      .then((d) => { if (alive) { setSlots(d.slots || []); setClosed(!!d.closed); } })
      .catch(() => alive && setSlots([]));
    return () => { alive = false; };
  }, [date, serviceId, step]);

  const availableCount = slots?.filter((s) => s.available).length ?? 0;

  function validate() {
    const e: Record<string, string> = {};
    if (form.customerName.trim().length < 2) e.customerName = t("errName");
    if (!/^0\d{9}$/.test(form.phone.trim())) e.phone = t("errPhone");
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit() {
    if (!service || !start) return;
    setSubmitting(true); setServerError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serviceId: service.id, date, startTime: start, ...form, locale, source: "WEB" }),
      });
      const data = (await res.json()) as { booking: { code: string } };
      if (res.status === 201) { router.push(`/booking/success/${data.booking.code}`); return; }
      if (res.status === 409) { setServerError(t("errSlotTaken")); setStep(2); setStart(null); setSlots(null); return; }
      setServerError(t("errGeneric"));
    } catch { setServerError(t("errGeneric")); }
    finally { setSubmitting(false); }
  }

  const steps = [t("step1"), t("step2"), t("step3"), t("step4")];

  return (
    <div>
      <h1 className="font-display text-3xl font-bold">{t("title")}</h1>
      <ol className="mt-5 grid grid-cols-4 gap-2 text-xs font-medium">
        {steps.map((label, i) => (
          <li key={label} className={`border-t-4 pt-2 ${i + 1 <= step ? "border-jade text-jade" : "border-line text-muted"}`}>{i + 1}. {label}</li>
        ))}
      </ol>

      {serverError && <div className="mt-4 rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">{serverError}</div>}

      {step === 1 && (
        <section className="mt-6">
          <h2 className="text-lg font-semibold">{t("pickService")}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {services.map((s) => (
              <button key={s.id} type="button" onClick={() => { setServiceId(s.id); setStart(null); setStep(2); }}
                className={`card flex items-start justify-between gap-3 p-4 text-left transition hover:border-jade ${serviceId === s.id ? "border-jade ring-2 ring-jade/25" : ""}`}>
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
        <section className="mt-6 grid gap-6 md:grid-cols-[320px_1fr]">
          <div>
            <button type="button" className="text-sm text-muted hover:text-jade" onClick={() => setStep(1)}>‹ {service.name} · {c("minutes", { n: service.durationMin })}</button>
            <h2 className="mt-3 text-lg font-semibold">{t("pickDate")}</h2>
            <Calendar value={date} onChange={(d) => { setDate(d); setStart(null); }} locale={locale} min={todayStr()} />
          </div>
          <div>
            <h2 className="text-lg font-semibold">{t("pickTime")}</h2>
            <div className="mt-1 text-sm text-muted">
              {formatDateLong(date, locale)}{slots && !closed ? ` · ${t("slotsLeft", { n: availableCount })}` : ""}
            </div>
            {slots === null ? <div className="mt-4 text-sm text-muted">{c("loading")}</div>
              : closed || availableCount === 0 ? <div className="mt-4 rounded-xl bg-jade-soft px-4 py-3 text-sm">{t("noSlots")}</div>
              : (
                <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {slots.map((s) => (
                    <button key={s.start} type="button" disabled={!s.available} onClick={() => setStart(s.start)}
                      title={!s.available ? t("full") : undefined}
                      className={`tabular rounded-xl border px-2 py-2.5 text-sm font-medium transition ${start === s.start ? "border-jade bg-jade text-white" : s.available ? "border-line bg-jade-soft hover:border-jade" : "border-dashed border-line text-muted/60 line-through"}`}>
                      {s.start}
                    </button>
                  ))}
                </div>
              )}
            <div className="card mt-6 p-4 text-sm">
              <div className="font-semibold">{t("summary")}</div>
              <div className="mt-1 flex justify-between"><span>{service.name}</span><span className="tabular font-bold">{formatVND(service.price)}</span></div>
              <div className="text-muted">{formatDateLong(date, locale)}{start ? ` · ${start}` : ""}</div>
            </div>
            <button type="button" disabled={!start} onClick={() => setStep(3)} className="btn-primary mt-4 w-full sm:w-auto">{c("next")}: {t("step3")}</button>
          </div>
        </section>
      )}

      {step === 3 && service && (
        <section className="mt-6 max-w-lg">
          <button type="button" className="text-sm text-muted hover:text-jade" onClick={() => setStep(2)}>‹ {formatDateLong(date, locale)} · {start}</button>
          <h2 className="mt-3 text-lg font-semibold">{t("yourInfo")}</h2>
          <form className="mt-4 grid gap-4" onSubmit={(e) => { e.preventDefault(); if (validate()) setStep(4); }}>
            <div>
              <label htmlFor="name" className="label">{t("name")} *</label>
              <input id="name" className="input" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} autoComplete="name" />
              {errors.customerName && <div className="mt-1 text-xs text-bad">{errors.customerName}</div>}
            </div>
            <div>
              <label htmlFor="phone" className="label">{t("phone")} *</label>
              <input id="phone" className="input tabular" inputMode="numeric" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} autoComplete="tel" placeholder="09xx xxx xxx" />
              <div className="mt-1 text-xs text-muted">{t("phoneHint")}</div>
              {errors.phone && <div className="mt-1 text-xs text-bad">{errors.phone}</div>}
            </div>
            <div>
              <label htmlFor="email" className="label">{t("email")}</label>
              <input id="email" type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" />
            </div>
            <div>
              <label htmlFor="note" className="label">{t("note")}</label>
              <textarea id="note" className="input" rows={3} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder={t("notePlaceholder")} />
            </div>
            <button type="submit" className="btn-primary">{c("next")}: {t("step4")}</button>
          </form>
        </section>
      )}

      {step === 4 && service && start && (
        <section className="mt-6 max-w-lg">
          <button type="button" className="text-sm text-muted hover:text-jade" onClick={() => setStep(3)}>‹ {c("back")}</button>
          <h2 className="mt-3 text-lg font-semibold">{t("summary")}</h2>
          <dl className="card mt-4 grid gap-3 p-5 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-muted">{t("step1")}</dt><dd className="text-right font-medium">{service.name}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">{t("step2")}</dt><dd className="text-right font-medium">{formatDateLong(date, locale)} · {start}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">{t("name")}</dt><dd className="text-right font-medium">{form.customerName}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">{t("phone")}</dt><dd className="tabular text-right font-medium">{form.phone}</dd></div>
            {form.note && <div className="flex justify-between gap-4"><dt className="text-muted">{t("note")}</dt><dd className="text-right">{form.note}</dd></div>}
            <div className="flex justify-between gap-4 border-t border-line pt-3"><dt className="font-semibold">{t("estimate")}</dt><dd className="tabular text-lg font-bold text-jade">{formatVND(service.price)}</dd></div>
          </dl>
          <p className="mt-3 text-xs text-muted">{t("agree")}</p>
          <button type="button" onClick={submit} disabled={submitting} className="btn-primary mt-4 w-full">{submitting ? t("submitting") : t("submit")}</button>
          <p className="mt-3 text-center text-xs text-muted">Hotline {hotline}</p>
        </section>
      )}
    </div>
  );
}
