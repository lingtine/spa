import { useState } from "react";
import { Page, Header, Button, Icon, useSnackbar } from "zmp-ui";
import { spaToday } from "../api";
import { useStore } from "../store";
import { fmt, vnd } from "../i18n";
import LangSwitch from "../components/LangSwitch";
import { Skeleton } from "../components/States";
import { callHotline, chatWithOA, followSpaOA, loginWithZalo, openMaps, ZaloLoginError } from "../zalo";

const VERSION = "1.1.0";

export default function Profile() {
  const { tr, settings, profile, setProfile } = useStore();
  const { openSnackbar } = useSnackbar();
  const [busy, setBusy] = useState(false);
  const today = spaToday().weekday;

  async function signIn() {
    setBusy(true);
    try { setProfile((await loginWithZalo(true)).profile); }
    catch (e) { openSnackbar({ type: "error", text: e instanceof ZaloLoginError && e.reason === "token" ? tr.zaloTokenFail : tr.zaloAuthFail }); }
    finally { setBusy(false); }
  }

  const lead = (m: number) => (m % 60 === 0 ? `${m / 60} ${tr.hoursUnit}` : `${m} ${tr.minUnit}`);
  const dep = settings?.deposit;
  // Monday first, like a printed opening-hours board.
  const week = settings?.weekHours ? [...settings.weekHours].sort((a, b) => ((a.weekday + 6) % 7) - ((b.weekday + 6) % 7)) : [];

  return (
    <Page className="page">
      <Header title={tr.profile} showBackIcon={false} />

      <section className="card me">
        <span className="me-av">{profile ? profile.name.trim().charAt(0).toUpperCase() : <Icon icon="zi-user" size={26} />}</span>
        {profile ? (
          <span className="me-text"><b>{profile.name}</b><span className="muted">{profile.phone || "—"}</span></span>
        ) : (
          <span className="me-text">
            <b>{tr.guest}</b>
            <span className="muted">{tr.signInLede}</span>
            <Button size="small" loading={busy} style={{ marginTop: 10, alignSelf: "flex-start" }} onClick={signIn}>{tr.signIn}</Button>
          </span>
        )}
      </section>

      <h2 className="h2">{tr.contact}</h2>
      {!settings ? <Skeleton rows={1} height={180} /> : (
        <div className="card menu">
          <button type="button" className="menu-row" onClick={() => callHotline(settings.hotline)}>
            <span className="info-ic"><Icon icon="zi-call" size={18} /></span>
            <span className="menu-text"><b>{tr.hotline}</b><span className="muted">{settings.hotline}</span></span>
            <Icon icon="zi-chevron-right" size={18} className="svc-go" />
          </button>
          <button type="button" className="menu-row" onClick={chatWithOA}>
            <span className="info-ic"><Icon icon="zi-chat" size={18} /></span>
            <span className="menu-text"><b>Chat Zalo</b></span>
            <Icon icon="zi-chevron-right" size={18} className="svc-go" />
          </button>
          <button type="button" className="menu-row" onClick={followSpaOA}>
            <span className="info-ic"><Icon icon="zi-notif" size={18} /></span>
            <span className="menu-text"><b>{tr.followOAShort}</b><span className="muted">{tr.followOA}</span></span>
            <Icon icon="zi-chevron-right" size={18} className="svc-go" />
          </button>
          <button type="button" className="menu-row" onClick={() => openMaps(settings.address)}>
            <span className="info-ic"><Icon icon="zi-location" size={18} /></span>
            <span className="menu-text"><b>{tr.directions}</b><span className="muted">{settings.address}</span></span>
            <Icon icon="zi-chevron-right" size={18} className="svc-go" />
          </button>
        </div>
      )}

      {week.length > 0 && (
        <>
          <h2 className="h2">{tr.weekHours}</h2>
          <div className="card hours">
            {week.map((h) => (
              <div key={h.weekday} className={`hours-row ${h.weekday === today ? "today" : ""}`}>
                <span>{tr.dowLong[h.weekday]}{h.weekday === today ? ` · ${tr.today}` : ""}</span>
                <b className={h.closed ? "text-bad" : ""}>{h.closed ? tr.closed : `${h.openTime} – ${h.closeTime}`}</b>
              </div>
            ))}
          </div>
        </>
      )}

      {settings && (
        <>
          <h2 className="h2">{tr.policy}</h2>
          <ul className="card policy">
            <li>{fmt(tr.policyCancel, { lead: lead(settings.cancelLeadMin) })}</li>
            <li>{fmt(tr.policyReschedule, { n: settings.maxReschedules })}</li>
            <li>{dep?.mode === "ALL" ? fmt(tr.policyDeposit, { value: dep.type === "PERCENT" ? `${dep.value}%` : vnd(dep.value), min: dep.expireMin }) : dep?.mode === "NO_SHOW" ? tr.depositMaybe : tr.policyNoDeposit}</li>
          </ul>
        </>
      )}

      <h2 className="h2">{tr.prefs}</h2>
      <div className="card menu">
        <div className="menu-row">
          <span className="info-ic"><Icon icon="zi-more-grid" size={18} /></span>
          <span className="menu-text"><b>{tr.language}</b></span>
          <LangSwitch />
        </div>
      </div>

      <p className="foot">{settings?.spaName || "Sen Spa"} · {tr.version} {VERSION}</p>
    </Page>
  );
}
