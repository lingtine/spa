import { useEffect, useMemo, useState } from "react";
import { Page, Header, Button, Input, useNavigate, useSnackbar } from "zmp-ui";
import { useLocation } from "react-router-dom";
import { api, type Service, type Slot } from "../api";
import { useStore } from "../store";
import { dateLabel, vnd } from "../i18n";
import ServiceItem from "../components/ServiceItem";
import { loginWithZalo } from "../zalo";

const pad = (n: number) => String(n).padStart(2, "0");
function nextDays(n: number) {
  const out: string[] = [];
  const base = new Date(Date.now() + 7 * 3600_000);
  for (let i = 0; i < n; i++) { const d = new Date(base.getTime() + i * 86400_000); out.push(`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`); }
  return out;
}

export default function Booking() {
  const { tr, lang, services, profile, setProfile } = useStore();
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const preset = new URLSearchParams(useLocation().search).get("service");
  const [service, setService] = useState<Service | null>(null);
  const [step, setStep] = useState(1);
  const days = useMemo(() => nextDays(14), []);
  const [date, setDate] = useState(days[0]);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [start, setStart] = useState<string | null>(null);
  const [name, setName] = useState(profile?.name || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (preset && !service) { const s = services.find((x) => x.id === preset); if (s) { setService(s); setStep(2); } } }, [preset, services, service]);
  useEffect(() => { if (!service || step !== 2) return; setSlots(null); api.availability(date, service.id).then((r) => setSlots(r.ok && !r.data.closed ? r.data.slots : [])); }, [date, service, step]);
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
      const r = await api.createBooking({ serviceId: service.id, date, startTime: start, customerName: name.trim(), phone, note, locale: lang, source: "MINIAPP" });
      if (r.status === 201) { navigate(`/success/${r.data.booking.code}`); return; }
      if (r.status === 409) { setErr(tr.slotTaken); setStep(2); setStart(null); return; }
      setErr(tr.errGeneric);
    } finally { setBusy(false); }
  }

  const open = slots?.filter((s) => s.available).length ?? 0;
  return (
    <Page className="page">
      <Header title={tr.book} showBackIcon={step > 1} onBackClick={() => setStep((s) => Math.max(1, s - 1))} />
      <div className="steps">{[tr.step1, tr.step2, tr.step3].map((l, i) => <div key={l} className={i + 1 <= step ? "on" : ""}>{i + 1}. {l}</div>)}</div>
      {err && <div className="err" style={{ marginBottom: 8 }}>{err}</div>}

      {step === 1 && services.map((s) => <ServiceItem key={s.id} s={s} onPick={(x) => { setService(x); setStart(null); setStep(2); }} />)}

      {step === 2 && service && (
        <>
          <div className="card row"><div><b>{service.name}</b><div className="muted">{service.durationMin} {tr.min}</div></div><div className="price">{vnd(service.price)}</div></div>
          <h2 className="h2">{tr.pickDate}</h2>
          <div className="days">{days.map((d) => { const [, , dd] = d.split("-"); const dow = tr.dow[new Date(`${d}T00:00:00+07:00`).getUTCDay()]; return <button type="button" key={d} className={`day ${d === date ? "on" : ""}`} onClick={() => { setDate(d); setStart(null); }}>{dow}<b>{Number(dd)}</b></button>; })}</div>
          <h2 className="h2">{tr.pickTime} <span className="muted">· {dateLabel(date, lang)}</span></h2>
          {slots === null ? <div className="muted">…</div> : open === 0 ? <div className="card muted">{tr.noSlots}</div> : (
            <div className="slots">{slots.map((s) => <button type="button" key={s.start} className={`slot ${start === s.start ? "on" : ""}`} disabled={!s.available} onClick={() => setStart(s.start)}>{s.start}</button>)}</div>
          )}
          <div className="sticky"><Button fullWidth disabled={!start} onClick={() => setStep(3)}>{tr.next}</Button></div>
        </>
      )}

      {step === 3 && service && start && (
        <>
          <div className="card">
            <div style={{ fontWeight: 600 }}>{tr.summary}</div>
            <div className="row" style={{ marginTop: 6 }}><span>{service.name}</span><span className="price">{vnd(service.price)}</span></div>
            <div className="muted">{dateLabel(date, lang)} · {start}</div>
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
