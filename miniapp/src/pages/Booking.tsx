import { useEffect, useRef, useState } from "react";
import { Page, Header, Button, Input, useNavigate, useSnackbar } from "zmp-ui";
import { useLocation } from "react-router-dom";
import { api, depositValueFor, isPhone, normalizePhone, spaToday, type Staff } from "../api";
import { useStore } from "../store";
import { dateLabel, errorText, fmt, vnd } from "../i18n";
import ServiceItem from "../components/ServiceItem";
import SlotPick from "../components/SlotPick";
import { ErrorCard, HotlineButton, Skeleton } from "../components/States";
import { loginWithZalo, openPayment, ZaloLoginError } from "../zalo";

/** Wizard state survives step changes, remounts and hardware back (per app session). */
type Draft = { serviceId: string | null; addonIds: string[]; date: string; staffId: string | null; start: string | null; name: string; phone: string; note: string; notice: string | null; phoneManual: boolean; /** Pay with a treatment course when one fits (the customer can switch it off). */ useCourse: boolean };
const KEY = "booking_draft";
const emptyDraft = (): Draft => ({ serviceId: null, addonIds: [], date: spaToday().date, staffId: null, start: null, name: "", phone: "", note: "", notice: null, phoneManual: false, useCourse: true });
function loadDraft(): Draft {
  try { return { ...emptyDraft(), ...(JSON.parse(sessionStorage.getItem(KEY) || "{}") as Partial<Draft>) }; } catch { return emptyDraft(); }
}
const SLOT_ERRORS = ["SLOT_TAKEN", "PAST", "TOO_FAR", "DAY_OFF"];
const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((n, x) => n + f(x), 0);

export default function Booking() {
  const { tr, lang, services, servicesState, reloadServices, settings, profile, setProfile, courses, reloadCourses } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const { openSnackbar } = useSnackbar();
  const sp = new URLSearchParams(location.search);
  const preset = sp.get("service");
  const step = Math.min(3, Math.max(1, Number(sp.get("step")) || (preset ? 2 : 1)));
  const pushed = !!(location.state as { pushed?: boolean } | null)?.pushed;

  const [draft, setDraftState] = useState<Draft>(loadDraft);
  const setDraft = (patch: Partial<Draft>) => setDraftState((d) => { const n = { ...d, ...patch }; sessionStorage.setItem(KEY, JSON.stringify(n)); return n; });
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [nameErr, setNameErr] = useState<string | null>(null);
  const [phoneErr, setPhoneErr] = useState<string | null>(null);
  const [formErr, setFormErr] = useState<{ text: string; hotline?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const formErrRef = useRef<HTMLDivElement>(null);
  /** Set once a booking is created so the guards below don't fight the navigation to /success. */
  const doneRef = useRef(false);

  // The URL preset wins on the first render, before the effect below copies it into the draft.
  const service = services.find((x) => x.id === (preset || draft.serviceId)) || null;
  const url = (n: number) => `/booking?${preset ? `service=${preset}&` : ""}step=${n}`;
  const goto = (n: number) => navigate(url(n), { state: { pushed: true } });
  /** Back one step; history back when this step was pushed (or came from ServiceDetail). */
  function back() {
    if (step === 1) return location.key !== "default" ? navigate(-1) : navigate("/", { replace: true });
    if (step === 2 && preset) return navigate(-1);
    if (pushed) return navigate(-1);
    navigate(url(Math.max(1, step - 1)), { replace: true });
  }

  // Preset from ServiceDetail: switch the draft to that service.
  useEffect(() => { if (preset && draft.serviceId !== preset) setDraft({ serviceId: preset, addonIds: [], staffId: null, start: null, notice: null }); }, [preset]); // eslint-disable-line react-hooks/exhaustive-deps
  // Guard deep links / reloads into a step whose data is missing.
  // Step 3 without a slot (reload, or the slot was rejected) goes back to step 2.
  useEffect(() => { if (location.pathname === "/booking") doneRef.current = false; }, [location.key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (doneRef.current || servicesState === "loading") return;
    if (step >= 2 && !service && servicesState === "ok") navigate("/booking?step=1", { replace: true }); // unknown/removed service: drop the preset
    else if (step === 3 && !draft.start) back();
  }, [step, service, servicesState, draft.start]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setStaffList([]); if (service) api.staff(service.id).then((r) => setStaffList(r.ok ? r.data.staff : [])); }, [service?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (profile) setDraft({ name: draft.name || profile.name, phone: draft.phone || profile.phone || "" }); }, [profile]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (formErr) formErrRef.current?.scrollIntoView({ block: "center", behavior: "smooth" }); }, [formErr]);

  // Add-ons the chosen service allows (drafts may hold ids from another service).
  const addonList = service?.addons ?? [];
  const addons = addonList.filter((a) => draft.addonIds.includes(a.id));
  const addonKey = addons.map((a) => a.id).join(",");
  const addonMin = sum(addons, (a) => a.durationMin);
  const totalPrice = (service?.price ?? 0) + sum(addons, (a) => a.price);
  const toggleAddon = (id: string) => setDraft({ addonIds: draft.addonIds.includes(id) ? draft.addonIds.filter((x) => x !== id) : [...draft.addonIds, id], start: null });

  // A course of this service with a free session, still valid on the chosen day, pays for the visit.
  const course = (service && profile && courses.find((c) => c.serviceId === service.id && c.state === "ACTIVE" && c.available > 0 && (!c.expiresOn || c.expiresOn >= draft.date))) || null;
  const paying = course && draft.useCourse ? course : null;
  const dueTotal = (paying ? 0 : service?.price ?? 0) + sum(addons, (a) => a.price);

  const deposit = settings?.deposit;
  // Prepaid visits need no deposit.
  const depositAmount = service && !paying && deposit?.mode === "ALL" ? depositValueFor({ depositType: deposit.type, depositValue: deposit.value }, totalPrice) : 0;

  async function useZalo() {
    setBusy(true);
    try {
      const { profile: p, phoneDenied } = await loginWithZalo(true);
      setProfile(p);
      if (phoneDenied) setDraft({ phoneManual: true });
    } catch (e) {
      openSnackbar({ type: "error", text: e instanceof ZaloLoginError && e.reason === "token" ? tr.zaloTokenFail : tr.zaloAuthFail });
      setDraft({ phoneManual: true });
    } finally { setBusy(false); }
  }

  async function submit() {
    if (!service || !draft.start) return;
    const phone = normalizePhone(draft.phone);
    const name = draft.name.trim();
    setDraft({ phone });
    const nErr = name.length < 2 ? tr.errName : null;
    const pErr = !isPhone(phone) ? tr.errPhone : null;
    setNameErr(nErr); setPhoneErr(pErr); setFormErr(null);
    if (nErr || pErr) return;
    setBusy(true);
    try {
      if (!profile) { try { setProfile((await loginWithZalo(false)).profile); } catch { /* continue without session */ } }
      const r = await api.createBooking({ serviceId: service.id, ...(draft.staffId ? { staffId: draft.staffId } : {}), ...(addons.length ? { addonIds: addons.map((a) => a.id) } : {}), date: draft.date, startTime: draft.start, customerName: name, phone, note: draft.note, locale: lang, source: "MINIAPP", ...(paying ? { customerPackageId: paying.id } : {}) });
      if (r.status === 201 && r.data.booking) {
        const b = r.data.booking;
        doneRef.current = true;
        const cleared: Draft = { ...draft, phone, name, serviceId: null, addonIds: [], staffId: null, start: null, note: "", notice: null };
        sessionStorage.setItem(KEY, JSON.stringify(cleared));
        if (r.data.payUrl) await openPayment(r.data.payUrl);
        navigate(`/success/${b.code}`, { replace: true, state: { booking: b, paying: !!r.data.payUrl } });
        setDraftState(cleared);
        if (paying) reloadCourses();
        return;
      }
      const code = r.data.error;
      const text = errorText(tr, r.status, code, { maxAdvanceDays: settings?.maxAdvanceDays });
      openSnackbar({ type: "error", text });
      // Clearing the slot sends step 3 back to step 2 (guard above), where the notice is shown.
      if (code && SLOT_ERRORS.includes(code)) { setDraft({ start: null, notice: text }); return; }
      // The course no longer fits (other phone number, last session just booked…): offer to book as usual.
      if (code === "PACKAGE_INVALID" || code === "PACKAGE_EMPTY") { setDraft({ useCourse: false }); reloadCourses(); setFormErr({ text: tr.errCourse }); return; }
      if (code === "ADDON_INVALID") { setDraft({ addonIds: [], start: null, notice: tr.errAddon }); return; }
      if (code === "BLOCKED" || r.status === 403) { setFormErr({ text: tr.blocked, hotline: true }); return; }
      if (r.status === 422 && r.data.issues) {
        const is = r.data.issues;
        if (is.customerName) setNameErr(tr.errName);
        if (is.phone) setPhoneErr(tr.errPhone);
        if (!is.customerName && !is.phone) setFormErr({ text: tr.errValidation });
        return;
      }
      setFormErr({ text });
    } finally { setBusy(false); }
  }

  const showZaloCard = !profile?.phone && !draft.phoneManual;
  return (
    <Page className={`page flow ${step >= 2 ? "has-sticky" : ""}`}>
      <Header title={tr.book} onBackClick={back} />
      <ol className="stepper">{[tr.step1, tr.step2, tr.step3].map((l, i) => <li key={l} className={i + 1 < step ? "done" : i + 1 === step ? "on" : ""} aria-current={i + 1 === step ? "step" : undefined}><span>{i + 1 < step ? "✓" : i + 1}</span>{l}</li>)}</ol>

      {step === 1 && (services.length === 0
        ? (servicesState === "error" ? <ErrorCard onRetry={reloadServices} /> : servicesState === "loading" ? <Skeleton rows={4} /> : <div className="card muted">{tr.noServices}</div>)
        : services.map((s) => <ServiceItem key={s.id} s={s} selected={s.id === draft.serviceId} onPick={(x) => { if (x.id !== draft.serviceId) setDraft({ serviceId: x.id, addonIds: [], staffId: null, start: null, notice: null }); goto(2); }} />))}

      {step >= 2 && !service && servicesState !== "ok" && (servicesState === "error" ? <ErrorCard onRetry={reloadServices} /> : <Skeleton rows={3} />)}

      {step === 2 && service && (
        <>
          <ServiceItem s={service} selected onPick={back} />
          {draft.notice && <div className="card notice-bad" role="alert">{draft.notice}</div>}
          {addonList.length > 0 && (
            <>
              <h2 className="h2">{tr.addonsTitle}</h2>
              <div className="muted" style={{ marginTop: -4, marginBottom: 8 }}>{tr.addonsHint}</div>
              <div className="addons">
                {addonList.map((a) => {
                  const on = draft.addonIds.includes(a.id);
                  return (
                    <button key={a.id} type="button" role="checkbox" aria-checked={on} className={`addon ${on ? "on" : ""}`} onClick={() => toggleAddon(a.id)}>
                      <span className="addon-check" aria-hidden="true">{on ? "✓" : ""}</span>
                      <span className="addon-body"><b>{a.name}</b><span className="muted">+{a.durationMin} {tr.min}</span></span>
                      <span className="price">+{vnd(a.price)}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {staffList.length > 0 && (
            <>
              <h2 className="h2">{tr.pickStaff}</h2>
              <div className="chips">
                <button type="button" className={`chip ${draft.staffId === null ? "on" : ""}`} onClick={() => setDraft({ staffId: null, start: null })}>{tr.anyStaff}</button>
                {staffList.map((s) => <button type="button" key={s.id} className={`chip ${draft.staffId === s.id ? "on" : ""}`} onClick={() => setDraft({ staffId: s.id, start: null })}>{s.name}</button>)}
              </div>
            </>
          )}
          <SlotPick serviceId={service.id} addons={addonKey || undefined} staffId={draft.staffId} date={draft.date} onDate={(d) => setDraft({ date: d, start: null })} start={draft.start} onStart={(s) => setDraft({ start: s, notice: null })} />
          <div className="sticky"><Button fullWidth disabled={!draft.start} onClick={() => goto(3)}>{tr.next}{draft.start ? ` · ${draft.start}` : ""}{addons.length ? ` · ${vnd(totalPrice)}` : ""}</Button></div>
        </>
      )}

      {step === 3 && service && draft.start && (
        <>
          <div className="card">
            <div style={{ fontWeight: 600 }}>{tr.summary}</div>
            <div className="row" style={{ marginTop: 6 }}><span>{service.name}</span><span className="price">{paying ? <><s className="muted" style={{ fontWeight: 400, marginRight: 6 }}>{vnd(service.price)}</s>{vnd(0)}</> : vnd(service.price)}</span></div>
            {addons.map((a) => <div key={a.id} className="row muted" style={{ marginTop: 2 }}><span>+ {a.name}</span><span>{vnd(a.price)}</span></div>)}
            {addons.length > 0 && <div className="row" style={{ marginTop: 6, paddingTop: 6, borderTop: "1px solid #eeebe4" }}><b>{tr.grandTotal} · {service.durationMin + addonMin} {tr.min}</b><span className="price">{vnd(dueTotal)}</span></div>}
            <div className="muted">{dateLabel(draft.date, lang)} · {draft.start}{staffList.length > 0 ? ` · ${staffList.find((s) => s.id === draft.staffId)?.name ?? tr.anyStaff}` : ""}</div>
            {depositAmount > 0 && deposit && (
              <div className="deposit-row">{fmt(tr.depositRow, { amount: vnd(depositAmount), min: deposit.expireMin })}</div>
            )}
            {deposit?.mode === "NO_SHOW" && !paying && <div className="muted" style={{ marginTop: 6 }}>{tr.depositMaybe}</div>}
          </div>
          {course && (
            <button type="button" role="checkbox" aria-checked={!!paying} className={`addon ${paying ? "on" : ""}`} style={{ marginTop: 10 }} onClick={() => setDraft({ useCourse: !draft.useCourse })}>
              <span className="addon-check" aria-hidden="true">{paying ? "✓" : ""}</span>
              <span className="addon-body"><b>{tr.courseUse}</b><span className="muted">{lang === "en" ? course.nameEn : course.nameVi} · {fmt(tr.courseAvailable, { n: course.available })}</span></span>
            </button>
          )}
          <h2 className="h2">{tr.yourInfo}</h2>
          {showZaloCard && (
            <div className="card" style={{ background: "var(--jade-soft)", borderColor: "var(--jade)" }}>
              <div className="muted" style={{ color: "var(--ink)" }}>{tr.zaloExplain}</div>
              <Button size="small" style={{ marginTop: 8 }} loading={busy} onClick={useZalo}>{tr.getFromZalo}</Button>
            </div>
          )}
          {draft.phoneManual && !profile?.phone && <div className="muted" style={{ marginBottom: 4 }}>{tr.phoneManual}</div>}
          <div style={{ marginTop: 10 }}>
            <Input label={tr.name} value={draft.name} autoComplete="name" status={nameErr ? "error" : undefined} errorText={nameErr || undefined}
              onChange={(e) => { setDraft({ name: e.target.value }); if (nameErr) setNameErr(null); }} />
            <Input label={tr.phone} type="text" inputMode="tel" autoComplete="tel" placeholder={tr.phonePh} value={draft.phone}
              status={phoneErr ? "error" : undefined} errorText={phoneErr || undefined}
              onChange={(e) => { setDraft({ phone: e.target.value.replace(/[^\d+\s.-]/g, "").slice(0, 16) }); if (phoneErr) setPhoneErr(null); }}
              onBlur={() => { const p = normalizePhone(draft.phone); setDraft({ phone: p }); if (p && !isPhone(p)) setPhoneErr(tr.errPhone); }} />
            <Input.TextArea label={tr.note} placeholder={tr.notePh} value={draft.note} onChange={(e) => setDraft({ note: e.target.value })} />
          </div>
          {formErr && (
            <div ref={formErrRef} className="card notice-bad" role="alert" style={{ marginTop: 10 }}>
              <div>{formErr.text}</div>
              {formErr.hotline && <div style={{ marginTop: 8 }}><HotlineButton /></div>}
            </div>
          )}
          <div className="sticky">
            <Button fullWidth loading={busy} onClick={submit}>
              {depositAmount > 0 ? fmt(tr.confirmDeposit, { amount: vnd(depositAmount) }) : paying && dueTotal === 0 ? `${tr.confirm} · ${tr.coursePrepaid}` : `${tr.confirm} · ${vnd(dueTotal)}`}
            </Button>
          </div>
        </>
      )}
    </Page>
  );
}
