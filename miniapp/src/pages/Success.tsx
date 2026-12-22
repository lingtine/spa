import { useCallback, useEffect, useRef, useState } from "react";
import { Page, Header, Button, Spinner, useNavigate, useSnackbar } from "zmp-ui";
import { useLocation, useParams } from "react-router-dom";
import { api, fmtSpaTime, getSession, type Booking } from "../api";
import { useStore } from "../store";
import { dateLabel, errorText, fmt, vnd } from "../i18n";
import { fetchMyBookings, followSpaOA, onAppReturn, openPayment } from "../zalo";
import { HotlineButton } from "../components/States";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const POLLS = 5;

function mmss(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

type View = "loading" | "unknown" | "paid" | "deposit" | "expired" | "cancelled" | "confirmed" | "pending" | "other";

export default function Success() {
  const { code = "" } = useParams();
  const { tr, lang, setProfile } = useStore();
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const nav = (useLocation().state || {}) as { booking?: Booking; paying?: boolean };
  const [booking, setBooking] = useState<Booking | null>(nav.booking ?? null);
  const [checking, setChecking] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const polling = useRef(false);
  const latest = useRef<Booking | null>(booking);
  latest.current = booking;

  /** Real state: my bookings when signed in, else lookup by code + phone from the wizard, else the wizard's copy. */
  const load = useCallback(async (): Promise<Booking | null> => {
    let found: Booking | null = null;
    if (getSession()) {
      const r = await fetchMyBookings();
      if (r.profile) setProfile(r.profile);
      found = r.bookings?.find((b) => b.code === code) ?? null;
    }
    const phone = latest.current?.phone || nav.booking?.phone;
    if (!found && phone) {
      const r = await api.lookup(code, phone);
      if (r.ok && r.data.booking) found = r.data.booking;
    }
    if (found) setBooking(found);
    setTried(true);
    return found ?? latest.current;
  }, [code]); // eslint-disable-line react-hooks/exhaustive-deps

  /** After the gateway: poll a few times until the IPN lands. */
  const pollPayment = useCallback(async () => {
    if (polling.current) return;
    polling.current = true; setChecking(true);
    try {
      for (let i = 0; i < POLLS; i++) {
        const b = await load();
        if (!b || b.paymentStatus !== "PENDING" || b.status !== "PENDING") break;
        if (i < POLLS - 1) await sleep(2500);
      }
    } finally { polling.current = false; setChecking(false); }
  }, [load]);

  useEffect(() => { if (nav.paying) pollPayment(); else load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => onAppReturn(() => {
    const b = latest.current;
    if (b && b.paymentStatus === "PENDING" && b.status === "PENDING") pollPayment(); else load();
  }), [load, pollPayment]);

  const expiresAt = booking?.expiresAt ? new Date(booking.expiresAt).getTime() : null;
  const awaitingDeposit = !!booking && booking.status === "PENDING" && booking.paymentStatus === "PENDING" && booking.depositAmount > 0;
  const expired = !!booking && booking.status === "PENDING" && expiresAt !== null && expiresAt <= now;
  // Tick the hold countdown; reload once when it hits zero (server cancels the hold).
  useEffect(() => {
    if (!expiresAt || booking?.status !== "PENDING") return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [expiresAt, booking?.status]);
  useEffect(() => { if (expired) load(); }, [expired]); // eslint-disable-line react-hooks/exhaustive-deps

  async function pay() {
    setBusy(true);
    const r = await api.pay(code);
    setBusy(false);
    if (r.ok && r.data.payUrl) { await openPayment(r.data.payUrl); pollPayment(); return; }
    openSnackbar({ type: "error", text: r.data.error === "TOO_LATE" ? tr.depositExpired : errorText(tr, r.status, r.data.error) });
    load();
  }

  const view: View = !booking ? (tried ? "unknown" : "loading")
    : booking.paymentStatus === "PAID" ? "paid"
    : booking.status === "CANCELLED" ? (booking.paymentStatus === "PENDING" || (expiresAt !== null && expiresAt <= now) ? "expired" : "cancelled")
    : expired ? "expired"
    : awaitingDeposit ? "deposit"
    : booking.status === "CONFIRMED" ? "confirmed"
    : booking.status === "PENDING" ? "pending" : "other";

  const icon = view === "deposit" ? "₫" : view === "expired" || view === "cancelled" ? "!" : view === "pending" ? "…" : "✓";
  const title = {
    loading: tr.successTitle, unknown: tr.successTitle, paid: tr.paidTitle, deposit: tr.depositTitle, expired: tr.expiredTitle, cancelled: tr.cancelledTitle,
    confirmed: tr.confirmedTitle, pending: tr.pendingTitle, other: booking ? tr.status[booking.status] || booking.status : "",
  }[view];
  const amount = booking ? vnd(booking.depositAmount) : "";
  const lede = {
    loading: "", unknown: tr.successLede, paid: fmt(tr.paidLede, { amount }), deposit: fmt(tr.depositLede, { amount }), expired: tr.depositExpired, cancelled: tr.cancelledLede,
    confirmed: tr.confirmedLede, pending: tr.successLede, other: "",
  }[view];
  const bad = view === "expired" || view === "cancelled";

  return (
    <Page className="page no-nav center">
      <Header title={tr.yourCode} showBackIcon={false} />
      {view === "loading" ? <div style={{ padding: 40 }}><Spinner /></div> : (
        <>
          <div className={`result-icon ${bad ? "bad" : ""}`}>{icon}</div>
          <div className="h1">{title}</div>
          {lede && <p className="muted">{lede}</p>}
          {view === "paid" && booking?.status === "PENDING" && <p className="muted">{tr.status.PENDING}</p>}
          {view === "pending" && expiresAt && <p className="muted">{fmt(tr.pendingExpiry, { time: fmtSpaTime(new Date(expiresAt)) })}</p>}
          {view === "deposit" && expiresAt && <div className="countdown">{fmt(tr.holdLeft, { time: mmss(expiresAt - now) })}</div>}
          {checking && <div className="checking"><Spinner /> <span>{tr.checkingPayment}</span></div>}
        </>
      )}
      <div className="card" style={{ marginTop: 16 }}>
        <div className="muted">{tr.yourCode}</div>
        <div className="code">{code}</div>
        {booking && (
          <div className="muted" style={{ marginTop: 6 }}>
            {lang === "en" ? booking.service.nameEn : booking.service.nameVi} · {dateLabel(booking.date, lang)} · {booking.startTime}{booking.staff ? ` · ${booking.staff.name}` : ""}
          </div>
        )}
      </div>
      <div style={{ display: "grid", gap: 8, marginTop: 16 }}>
        {view === "deposit" && <Button fullWidth loading={busy || checking} onClick={pay}>{tr.payDeposit} · {amount}</Button>}
        {bad && booking && <Button fullWidth onClick={() => navigate(`/booking?service=${booking.serviceId}`, { replace: true })}>{tr.bookAgain}</Button>}
        {bad && <HotlineButton small={false} />}
        {(view === "deposit" || view === "pending") && <Button fullWidth variant="tertiary" disabled={checking} onClick={() => pollPayment()}>{tr.refresh}</Button>}
        {!bad && <Button fullWidth variant={view === "deposit" ? "secondary" : "primary"} onClick={async () => { await followSpaOA(); navigate("/mine", { replace: true }); }}>{tr.followOA}</Button>}
        <Button fullWidth variant="secondary" onClick={() => navigate("/mine", { replace: true })}>{tr.viewMine}</Button>
      </div>
    </Page>
  );
}
