import { useEffect, useState } from "react";
import { Page, Header, Button, Input, useNavigate, useSnackbar } from "zmp-ui";
import { useLocation } from "react-router-dom";
import { api, type Service, type Staff } from "../api";
import { useStore } from "../store";
import { dateLabel, vnd } from "../i18n";
import ServiceItem from "../components/ServiceItem";
import SlotPick, { nextDays } from "../components/SlotPick";
import { loginWithZalo, openPayment } from "../zalo";

export default function Booking() {
  const { tr, lang, services, profile, setProfile } = useStore();
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const preset = new URLSearchParams(useLocation().search).get("service");
  const [service, setService] = useState<Service | null>(null);
  const [step, setStep] = useState(1);
  const [date, setDate] = useState(() => nextDays(1)[0]);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [staffId, setStaffId] = useState<string | null>(null);
  const [start, setStart] = useState<string | null>(null);
  const [name, setName] = useState(profile?.name || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (preset && !service) { const s = services.find((x) => x.id === preset); if (s) { setService(s); setStep(2); } } }, [preset, services, service]);
  useEffect(() => { setStaffId(null); setStaffList([]); if (service) api.staff(service.id).then((r) => setStaffList(r.ok ? r.data.staff : [])); }, [service]);
  useEffect(() => { if (profile) { setName((n) => n || profile.name); setPhone((p) => p || profile.phone || ""); } }, [profile]);

  async function useZalo() {
    setBusy(true);
    try { const p = await loginWithZalo(true); setProfile(p); } catch { openSnackbar({ type: "error", text: tr.errGeneric }); }
    finally { setBusy(false); }
  }

  async function submit() {
    if (!service || !start) return;
    if (name.trim().length < 2) return setErr(tr.errName);
    if (!/^0\d{9}$/.test(phone)) return setErr(tr.errPhone);
    setErr(null); setBusy(true);
    try {
      if (!profile) { try { setProfile(await loginWithZalo(false)); } catch { /* continue without session */ } }
      const r = await api.createBooking({ serviceId: service.id, ...(staffId ? { staffId } : {}), date, startTime: start, customerName: name.trim(), phone, note, locale: lang, source: "MINIAPP" });
      if (r.status === 201 && r.data.payUrl) { await openPayment(r.data.payUrl); navigate(`/success/${r.data.booking.code}?deposit=${r.data.booking.depositAmount}`); return; }
      if (r.status === 201) { navigate(`/success/${r.data.booking.code}`); return; }
      if (r.status === 409) { setErr(tr.slotTaken); setStep(2); setStart(null); return; }
      if (r.status === 403) { setErr(tr.blocked); return; }
      setErr(tr.errGeneric);
    } finally { setBusy(false); }
  }

  return (
    <Page className="page">
      <Header title={tr.book} showBackIcon={step > 1} onBackClick={() => setStep((s) => Math.max(1, s - 1))} />
      <div className="steps">{[tr.step1, tr.step2, tr.step3].map((l, i) => <div key={l} className={i + 1 <= step ? "on" : ""}>{i + 1}. {l}</div>)}</div>
      {err && <div className="err" style={{ marginBottom: 8 }}>{err}</div>}

      {step === 1 && services.map((s) => <ServiceItem key={s.id} s={s} onPick={(x) => { setService(x); setStart(null); setStep(2); }} />)}

      {step === 2 && service && (
        <>
          <div className="card row"><div><b>{service.name}</b><div className="muted">{service.durationMin} {tr.min}</div></div><div className="price">{vnd(service.price)}</div></div>
          {staffList.length > 0 && (
            <>
              <h2 className="h2">{tr.pickStaff}</h2>
              <div className="chips">
                <button type="button" className={`chip ${staffId === null ? "on" : ""}`} onClick={() => { setStaffId(null); setStart(null); }}>{tr.anyStaff}</button>
                {staffList.map((s) => <button type="button" key={s.id} className={`chip ${staffId === s.id ? "on" : ""}`} onClick={() => { setStaffId(s.id); setStart(null); }}>{s.name}</button>)}
              </div>
            </>
          )}
          <SlotPick serviceId={service.id} staffId={staffId} date={date} onDate={(d) => { setDate(d); setStart(null); }} start={start} onStart={setStart} />
          <div className="sticky"><Button fullWidth disabled={!start} onClick={() => setStep(3)}>{tr.next}</Button></div>
        </>
      )}

      {step === 3 && service && start && (
        <>
          <div className="card">
            <div style={{ fontWeight: 600 }}>{tr.summary}</div>
            <div className="row" style={{ marginTop: 6 }}><span>{service.name}</span><span className="price">{vnd(service.price)}</span></div>
            <div className="muted">{dateLabel(date, lang)} · {start}{staffList.length > 0 ? ` · ${staffList.find((s) => s.id === staffId)?.name ?? tr.anyStaff}` : ""}</div>
          </div>
          <h2 className="h2">{tr.yourInfo}</h2>
          {!profile?.phone && <div className="card" style={{ background: "var(--jade-soft)", borderColor: "var(--jade)" }}><div className="muted" style={{ color: "var(--ink)" }}>{tr.zaloExplain}</div><Button size="small" style={{ marginTop: 8 }} loading={busy} onClick={useZalo}>{tr.getFromZalo}</Button></div>}
          <div style={{ marginTop: 10 }}>
            <Input label={tr.name} value={name} onChange={(e) => setName(e.target.value)} />
            <Input label={tr.phone} type="text" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} />
            <Input.TextArea label={tr.note} placeholder={tr.notePh} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <div className="sticky"><Button fullWidth loading={busy} onClick={submit}>{tr.confirm} · {vnd(service.price)}</Button></div>
        </>
      )}
    </Page>
  );
}
