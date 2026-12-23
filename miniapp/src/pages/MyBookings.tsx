import { useEffect, useState } from "react";
import { Page, Header, Button, Input, Modal, Sheet, Switch, useNavigate, useSnackbar } from "zmp-ui";
import { api, bookingTotal, fmtSpaTime, isPhone, normalizePhone, spaDateTime, spaToday, type Booking } from "../api";
import { useStore } from "../store";
import { dateLabel, errorText, fmt, vnd } from "../i18n";
import { fetchMyBookings, openPayment } from "../zalo";
import SlotPick from "../components/SlotPick";
import { ErrorCard, HotlineButton, Skeleton } from "../components/States";
import BookingCalendar from "../components/BookingCalendar";

type View = "calendar" | "list";
const VIEW_KEY = "spa_bookings_view";

type Mode = "loading" | "ok" | "loginFailed" | "error";

export default function MyBookings() {
  const { tr, lang, profile, setProfile, settings } = useStore();
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const [mode, setMode] = useState<Mode>("loading");
  const [list, setList] = useState<Booking[]>([]);
  /** Bookings found by code + phone when Zalo login is unavailable. */
  const [found, setFound] = useState<Booking[]>([]);
  const [lookupCode, setLookupCode] = useState("");
  const [lookupPhone, setLookupPhone] = useState("");
  const [lookupErr, setLookupErr] = useState<string | null>(null);
  const [target, setTarget] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);
  const [moving, setMoving] = useState<Booking | null>(null);
  const [keepStaff, setKeepStaff] = useState(true);
  const [newDate, setNewDate] = useState(() => spaToday().date);
  const [newStart, setNewStart] = useState<string | null>(null);
  const [view, setViewState] = useState<View>(() => (localStorage.getItem(VIEW_KEY) === "list" ? "list" : "calendar"));
  const setView = (v: View) => { setViewState(v); localStorage.setItem(VIEW_KEY, v); };
  const [selDate, setSelDate] = useState<string | null>(null);
  const [month, setMonth] = useState<string | null>(null);
  const maxReschedules = settings?.maxReschedules ?? 2;
  const leadMin = settings?.cancelLeadMin ?? 0;

  async function load() {
    setMode((m) => (m === "ok" ? m : "loading"));
    const r = await fetchMyBookings();
    if (r.profile) setProfile(r.profile);
    if (r.bookings) { setList(r.bookings); setMode("ok"); return; }
    setMode(r.network ? "error" : "loginFailed");
  }
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function refreshFound() {
    const fresh = await Promise.all(found.map((b) => api.lookup(b.code, b.phone)));
    setFound(fresh.flatMap((r, i) => (r.ok && r.data.booking ? [r.data.booking] : [found[i]])));
  }
  const reloadAll = () => (mode === "ok" ? load() : refreshFound());

  async function lookup() {
    const phone = normalizePhone(lookupPhone);
    setLookupPhone(phone);
    if (!lookupCode.trim()) return setLookupErr(tr.lookupNotFound);
    if (!isPhone(phone)) return setLookupErr(tr.errPhone);
    setLookupErr(null); setBusy(true);
    const r = await api.lookup(lookupCode, phone);
    setBusy(false);
    if (r.ok && r.data.booking) { const b = r.data.booking; setFound((f) => [b, ...f.filter((x) => x.code !== b.code)]); setLookupCode(""); return; }
    setLookupErr(r.status === 404 ? tr.lookupNotFound : errorText(tr, r.status, r.data.error));
  }

  async function cancel() {
    if (!target) return;
    setBusy(true);
    const r = await api.cancel(target.code, target.phone);
    setBusy(false); setTarget(null);
    if (r.ok) { openSnackbar({ type: "success", text: tr.status.CANCELLED }); reloadAll(); }
    else { openSnackbar({ type: "error", text: errorText(tr, r.status, r.data.error) }); reloadAll(); }
  }

  async function pay(b: Booking) {
    const r = await api.pay(b.code);
    if (r.ok && r.data.payUrl) await openPayment(r.data.payUrl);
    else openSnackbar({ type: "error", text: r.data.error === "TOO_LATE" ? tr.depositExpired : errorText(tr, r.status, r.data.error) });
  }

  function openMove(b: Booking) {
    const today = spaToday().date;
    setMoving(b); setKeepStaff(!!b.staff); setNewDate(b.date < today ? today : b.date); setNewStart(null);
  }

  async function reschedule() {
    if (!moving || !newStart) return;
    setBusy(true);
    const staffId = keepStaff ? moving.staff?.id : null;
    const r = await api.reschedule(moving.code, moving.phone, newDate, newStart, staffId);
    setBusy(false);
    if (r.ok && r.data.booking) {
      const nb = r.data.booking;
      const changed = nb.staff && nb.staff.id !== moving.staff?.id;
      setMoving(null);
      openSnackbar({ type: "success", text: changed ? `${tr.rescheduled} · ${fmt(tr.staffChanged, { name: nb.staff!.name })}` : tr.rescheduled });
      setFound((f) => f.map((x) => (x.code === nb.code ? nb : x)));
      if (mode === "ok") load();
      return;
    }
    const e = r.data.error;
    openSnackbar({ type: "error", text: errorText(tr, r.status, e, { maxAdvanceDays: settings?.maxAdvanceDays }) });
    if (e === "SLOT_TAKEN" || e === "PAST" || e === "DAY_OFF" || e === "TOO_FAR") setNewStart(null);
    else { setMoving(null); reloadAll(); }
  }

  const today = spaToday().date;
  const isActive = (b: Booking) => b.status === "PENDING" || b.status === "CONFIRMED";
  const source = mode === "ok" ? list : found;
  const upcoming = source.filter((b) => b.date >= today && isActive(b));
  const past = source.filter((b) => !upcoming.includes(b));

  const Item = ({ b }: { b: Booking }) => {
    const cutoff = new Date(spaDateTime(b.date, b.startTime).getTime() - leadMin * 60_000);
    const beforeCutoff = cutoff.getTime() > Date.now();
    const left = Math.max(0, maxReschedules - b.rescheduleCount);
    const holdOpen = !b.expiresAt || new Date(b.expiresAt) > new Date();
    return (
      <div className={`card bk ${isActive(b) ? "" : "bk-past"}`}>
        <div className="bk-head">
          <div className="bk-date"><b>{b.date.slice(8, 10)}</b><small>{lang === "en" ? new Date(`${b.date}T00:00:00`).toLocaleString("en", { month: "short" }) : `Th${Number(b.date.slice(5, 7))}`}</small></div>
          <div className="bk-main">
            <b>{lang === "en" ? b.service.nameEn : b.service.nameVi}</b>
            <div className="muted">{dateLabel(b.date, lang)} · {b.startTime}–{b.endTime}{b.staff ? ` · ${b.staff.name}` : ""}</div>
            {(b.addons ?? []).length > 0 && <div className="bk-addons">+ {(b.addons ?? []).map((a) => (lang === "en" ? a.nameEn : a.nameVi)).join(", ")}</div>}
            {b.package && <div className="bk-addons">{tr.coursePrepaid} · {lang === "en" ? b.package.nameEn : b.package.nameVi}</div>}
            <div className="bk-code">{b.code}</div>
          </div>
          <span className={`status ${b.status}`}>{tr.status[b.status] || b.status}</span>
        </div>
        {b.depositAmount > 0 && <div className="muted" style={{ marginTop: 2 }}>{tr.deposit}: {vnd(b.depositAmount)} · {tr.payment[b.paymentStatus] || b.paymentStatus}</div>}
        {b.status === "PENDING" && b.paymentStatus === "PENDING" && holdOpen && <Button size="small" style={{ marginTop: 6 }} onClick={() => pay(b)}>{tr.payDeposit}</Button>}
        {isActive(b) && (
          <div className="muted" style={{ marginTop: 6 }}>
            {beforeCutoff ? <>{fmt(tr.cutoff, { time: fmtSpaTime(cutoff) })} · {fmt(tr.reschedulesLeft, { n: left })}</> : tr.cutoffPassed}
          </div>
        )}
        <div className="row" style={{ marginTop: 6, alignItems: "center" }}><span className="price">{vnd(bookingTotal(b))}</span>
          {isActive(b) && beforeCutoff && (
            <span>
              {left > 0 && <Button size="small" variant="tertiary" onClick={() => openMove(b)}>{tr.reschedule}</Button>}
              <Button size="small" variant="tertiary" style={{ color: "var(--bad)" }} onClick={() => setTarget(b)}>{tr.cancel}</Button>
            </span>
          )}
        </div>
        {isActive(b) && (!beforeCutoff || left === 0) && (
          <div style={{ marginTop: 6 }}>
            {beforeCutoff && <div className="muted" style={{ marginBottom: 6 }}>{tr.limitReached}</div>}
            <HotlineButton />
          </div>
        )}
      </div>
    );
  };

  // Calendar opens on today, or on the next upcoming booking when today has none.
  const focus = selDate ?? (source.some((b) => b.date === today) ? today : [...upcoming].sort((a, b) => a.date.localeCompare(b.date))[0]?.date ?? today);
  const shownMonth = month ?? focus.slice(0, 7);
  const dayList = source.filter((b) => b.date === focus).sort((a, b) => a.startTime.localeCompare(b.startTime));

  const Toggle = () => (
    <div className="seg" role="tablist" aria-label={tr.mine}>
      {(["calendar", "list"] as const).map((v) => (
        <button key={v} type="button" role="tab" aria-selected={view === v} className={view === v ? "on" : ""} onClick={() => setView(v)}>
          {v === "calendar" ? tr.viewCalendar : tr.viewList}
        </button>
      ))}
    </div>
  );

  const CalendarView = () => (
    <>
      <BookingCalendar bookings={source} month={shownMonth} onMonth={setMonth} selected={focus} onSelect={(d) => { setSelDate(d); setMonth(d.slice(0, 7)); }} today={today} tr={tr} lang={lang} />
      <h2 className="h2">{dateLabel(focus, lang)}</h2>
      {dayList.length > 0 ? dayList.map((b) => <Item key={b.code} b={b} />) : (
        <div className="card state-card">
          <div className="muted">{tr.noBookingsDay}</div>
          {focus >= today && <Button size="small" variant="secondary" style={{ marginTop: 10 }} onClick={() => navigate("/booking")}>{tr.newBooking}</Button>}
        </div>
      )}
    </>
  );

  const Bookings = () => (
    <>
      <Toggle />
      {view === "calendar" ? <CalendarView /> : <Lists />}
    </>
  );

  const Lists = () => (
    <>
      {upcoming.length > 0 && <h2 className="h2">{tr.upcoming}</h2>}{upcoming.map((b) => <Item key={b.code} b={b} />)}
      {past.length > 0 && <h2 className="h2">{tr.past}</h2>}{past.map((b) => <Item key={b.code} b={b} />)}
    </>
  );

  return (
    <Page className="page">
      <Header title={tr.mine} showBackIcon={false} />
      
      {mode === "loading" && <Skeleton rows={3} height={96} />}
      {mode === "error" && <ErrorCard onRetry={load} />}
      {mode === "ok" && (list.length === 0 ? (
        <div className="card state-card empty">
          <svg viewBox="0 0 200 160" width="120" height="96" aria-hidden="true">
            <circle cx="100" cy="86" r="62" fill="var(--jade-soft)" />
            <path d="M100 40c22 26 22 62 0 92-22-30-22-66 0-92z" fill="var(--lotus)" opacity=".8" />
            <path d="M100 132c-10-34-36-58-74-62 6 38 36 60 74 62z" fill="var(--jade)" opacity=".75" />
            <path d="M100 132c10-34 36-58 74-62-6 38-36 60-74 62z" fill="var(--jade)" opacity=".75" />
          </svg>
          <div style={{ marginTop: 8 }}>{tr.noBookings}</div>
          <Button size="medium" style={{ marginTop: 14 }} onClick={() => navigate("/booking")}>{tr.bookNow}</Button>
        </div>
        ) : <><Bookings /><Button fullWidth variant="secondary" style={{ marginTop: 16 }} prefixIcon={<span aria-hidden="true">＋</span>} onClick={() => navigate("/booking")}>{tr.newBooking}</Button></>)}
      {mode === "loginFailed" && (
        <>
          <div className="card state-card">
            <b>{tr.loginFailed}</b>
            <div className="muted" style={{ marginTop: 4 }}>{tr.loginFailedLede}</div>
            <Button size="small" variant="secondary" style={{ marginTop: 10 }} onClick={load}>{tr.retry}</Button>
          </div>
          <h2 className="h2">{tr.lookupTitle}</h2>
          <div className="card">
            <Input label={tr.yourCode} value={lookupCode} autoCapitalize="characters" onChange={(e) => setLookupCode(e.target.value.toUpperCase())} />
            <Input label={tr.phone} type="text" inputMode="tel" placeholder={tr.phonePh} value={lookupPhone} onChange={(e) => setLookupPhone(e.target.value.replace(/[^\d+\s.-]/g, "").slice(0, 16))} />
            {lookupErr && <div className="err">{lookupErr}</div>}
            <Button fullWidth size="medium" style={{ marginTop: 10 }} loading={busy} onClick={lookup}>{tr.lookupBtn}</Button>
          </div>
          {found.length > 0 && <Bookings />}
        </>
      )}
      <Modal visible={!!target} title={tr.cancel}
        description={target?.paymentStatus === "PAID" ? fmt(tr.cancelQPaid, { amount: vnd(target.depositAmount) }) : tr.cancelQ}
        onClose={() => setTarget(null)}
        actions={[{ text: tr.keep, close: true }, { text: tr.cancel, highLight: true, onClick: cancel, disabled: busy }]} />
      <Sheet visible={!!moving} onClose={() => setMoving(null)} autoHeight title={tr.reschedule}>
        {moving && (
          <div style={{ padding: "0 16px calc(16px + env(safe-area-inset-bottom))", maxHeight: "75vh", overflowY: "auto" }}>
            {moving.staff && (
              <div className="row" style={{ alignItems: "center", marginTop: 4 }}>
                <span>{keepStaff ? fmt(tr.keepStaff, { name: moving.staff.name }) : tr.anyStaffToggle}</span>
                <Switch checked={!keepStaff} aria-label={tr.anyStaffToggle} onChange={(e) => { setKeepStaff(!e.target.checked); setNewStart(null); }} />
              </div>
            )}
            <SlotPick serviceId={moving.serviceId} extraMin={(moving.addons ?? []).reduce((n, a) => n + a.durationMin, 0) || undefined} staffId={keepStaff ? moving.staff?.id : null} date={newDate} onDate={(d) => { setNewDate(d); setNewStart(null); }} start={newStart} onStart={setNewStart} />
            <Button fullWidth style={{ marginTop: 12 }} disabled={!newStart} loading={busy} onClick={reschedule}>{tr.rescheduleConfirm}{newStart ? ` · ${dateLabel(newDate, lang)} ${newStart}` : ""}</Button>
          </div>
        )}
      </Sheet>
    </Page>
  );
}
