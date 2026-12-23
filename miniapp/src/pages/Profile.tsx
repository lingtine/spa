import { useEffect, useState } from "react";
import { Page, Header, Button, Icon, useNavigate, useSnackbar } from "zmp-ui";
import { api, getSession, spaToday } from "../api";
import { useStore } from "../store";
import { fmt } from "../i18n";
import LangSwitch from "../components/LangSwitch";
import { Skeleton } from "../components/States";
import { callHotline, chatWithOA, followSpaOA, loginWithZalo, openMaps, ZaloLoginError } from "../zalo";

const VERSION = "1.1.0";

export default function Profile() {
  const { tr, settings, profile, setProfile, courses, phoneVerified } = useStore();
  const sessionsLeft = courses.filter((c) => c.state === "ACTIVE").reduce((n, c) => n + c.remaining, 0);
  const { openSnackbar } = useSnackbar();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  // Signed in from an earlier visit: load the full saved profile (email, birthday…).
  useEffect(() => { if (getSession()) api.profile().then((r) => { if (r.ok && r.data.profile) setProfile(r.data.profile); }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const today = spaToday().weekday;

  async function signIn() {
    setBusy(true);
    try {
      setProfile((await loginWithZalo(true)).profile);
      const r = await api.profile();
      if (r.ok && r.data.profile) setProfile(r.data.profile);
    }
    catch (e) { openSnackbar({ type: "error", text: e instanceof ZaloLoginError && e.reason === "token" ? tr.zaloTokenFail : tr.zaloAuthFail }); }
    finally { setBusy(false); }
  }

  // Monday first, like a printed opening-hours board.
  const week = settings?.weekHours ? [...settings.weekHours].sort((a, b) => ((a.weekday + 6) % 7) - ((b.weekday + 6) % 7)) : [];

  return (
    <Page className="page">
      <Header title={tr.profile} showBackIcon={false} />

      <section className="card me">
        <span className="me-av">{profile ? profile.name.trim().charAt(0).toUpperCase() : <Icon icon="zi-user" size={26} />}</span>
        {profile ? (
          <span className="me-text">
            <b>{profile.name}</b><span className="muted">{profile.phone || "—"}</span>
            <Button size="small" variant="secondary" style={{ marginTop: 10, alignSelf: "flex-start" }} onClick={() => navigate("/profile/edit")}>{tr.editProfile}</Button>
          </span>
        ) : (
          <span className="me-text">
            <b>{tr.guest}</b>
            <span className="muted">{tr.signInLede}</span>
            <Button size="small" loading={busy} style={{ marginTop: 10, alignSelf: "flex-start" }} onClick={signIn}>{tr.signIn}</Button>
          </span>
        )}
      </section>

      {profile && (
        <>
          <h2 className="h2">{tr.account}</h2>
          <button type="button" className="card menu menu-card" onClick={() => navigate("/profile/edit")}>
            {[
              { icon: "zi-call", label: tr.phone, value: profile.phone },
              { icon: "zi-chat", label: tr.email, value: profile.email },
              { icon: "zi-calendar", label: tr.birthday, value: profile.birthday ? profile.birthday.split("-").reverse().join("/") : null },
              { icon: "zi-user", label: tr.gender, value: profile.gender ? { FEMALE: tr.genderF, MALE: tr.genderM, OTHER: tr.genderO }[profile.gender] : null },
            ].map((r) => (
              <span key={r.label} className="menu-row">
                <span className="info-ic"><Icon icon={r.icon as "zi-call"} size={18} /></span>
                <span className="menu-text"><span className="muted">{r.label}</span><b className={r.value ? "" : "unset"}>{r.value || tr.notSet}</b></span>
              </span>
            ))}
          </button>
          {(courses.length > 0 || !phoneVerified) && (
            <button type="button" className="card menu menu-card" style={{ marginTop: 10 }} onClick={() => navigate("/courses")}>
              <span className="menu-row">
                <span className="info-ic"><Icon icon="zi-star" size={18} /></span>
                <span className="menu-text"><b>{tr.courses}</b><span className="muted">{!phoneVerified ? tr.coursesNeedPhoneShort : sessionsLeft > 0 ? fmt(tr.coursesLeft, { n: sessionsLeft }) : tr.coursesNoneLeft}</span></span>
                <Icon icon="zi-chevron-right" size={18} className="svc-go" />
              </span>
            </button>
          )}
        </>
      )}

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

      <h2 className="h2">{tr.policies}</h2>
      <div className="card menu">
        {([["booking", "zi-calendar", tr.policy], ["privacy", "zi-lock", tr.privacy], ["terms", "zi-note", tr.terms]] as const).map(([k, icon, label]) => (
          <button key={k} type="button" className="menu-row" onClick={() => navigate(`/policy/${k}`)}>
            <span className="info-ic"><Icon icon={icon} size={18} /></span>
            <span className="menu-text"><b>{label}</b></span>
            <Icon icon="zi-chevron-right" size={18} className="svc-go" />
          </button>
        ))}
      </div>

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
