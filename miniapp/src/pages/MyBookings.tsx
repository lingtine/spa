import { useEffect, useState } from "react";
import { Page, Header, Button, Modal, useSnackbar } from "zmp-ui";
import { api, getSession, type Booking } from "../api";
import { useStore } from "../store";
import { dateLabel, vnd } from "../i18n";
import { loginWithZalo } from "../zalo";

export default function MyBookings() {
  const { tr, lang, profile, setProfile } = useStore();
  const { openSnackbar } = useSnackbar();
  const [list, setList] = useState<Booking[] | null>(null);
  const [target, setTarget] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    if (!getSession()) { try { setProfile(await loginWithZalo(false)); } catch { setList([]); return; } }
    const r = await api.myBookings();
    setList(r.ok ? r.data.bookings : []);
  }
  useEffect(() => { load(); }, []);

  async function cancel() {
    if (!target) return;
    setBusy(true);
    const r = await api.cancel(target.code, target.phone);
    setBusy(false); setTarget(null);
    if (r.ok) { openSnackbar({ type: "success", text: tr.status.CANCELLED }); load(); }
    else openSnackbar({ type: "error", text: r.data.error === "TOO_LATE" ? tr.tooLate : tr.errGeneric });
  }

  const today = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
  const upcoming = (list || []).filter((b) => b.date >= today && (b.status === "PENDING" || b.status === "CONFIRMED"));
  const past = (list || []).filter((b) => !upcoming.includes(b));
  const Item = ({ b }: { b: Booking }) => (
    <div className="card">
      <div className="row"><b>{lang === "en" ? b.service.nameEn : b.service.nameVi}</b><span className={`status ${b.status}`}>{tr.status[b.status] || b.status}</span></div>
      <div className="muted" style={{ marginTop: 4 }}>{dateLabel(b.date, lang)} · {b.startTime} · {b.code}</div>
      <div className="row" style={{ marginTop: 6 }}><span className="price">{vnd(b.service.price)}</span>
        {(b.status === "PENDING" || b.status === "CONFIRMED") && <Button size="small" variant="tertiary" style={{ color: "var(--bad)" }} onClick={() => setTarget(b)}>{tr.cancel}</Button>}</div>
    </div>
  );
  return (
    <Page className="page">
      <Header title={tr.mine} showBackIcon={false} />
      {profile && <div className="muted" style={{ margin: "8px 0" }}>{profile.name}{profile.phone ? ` · ${profile.phone}` : ""}</div>}
      {list === null ? <div className="muted">…</div> : list.length === 0 ? <div className="card muted">{tr.noBookings}</div> : (
        <>
          {upcoming.length > 0 && <h2 className="h2">{tr.upcoming}</h2>}{upcoming.map((b) => <Item key={b.code} b={b} />)}
          {past.length > 0 && <h2 className="h2">{tr.past}</h2>}{past.map((b) => <Item key={b.code} b={b} />)}
        </>
      )}
      <Modal visible={!!target} title={tr.cancel} description={tr.cancelQ} onClose={() => setTarget(null)}
        actions={[{ text: tr.keep, close: true }, { text: tr.cancel, highLight: true, onClick: cancel, disabled: busy }]} />
    </Page>
  );
}
