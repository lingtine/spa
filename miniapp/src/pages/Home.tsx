import { Page, Header, Button, useNavigate } from "zmp-ui";
import { useStore } from "../store";
import { spaToday } from "../api";
import { fmt } from "../i18n";
import LangSwitch from "../components/LangSwitch";
import { ErrorCard, ServiceList, Skeleton } from "../components/States";
import { followSpaOA, chatWithOA, callHotline } from "../zalo";

export default function Home() {
  const { tr, settings, settingsState, reloadSettings } = useStore();
  const navigate = useNavigate();
  const todayHours = settings?.weekHours?.find((h) => h.weekday === spaToday().weekday);
  const hoursText = !settings ? "" : todayHours?.closed ? tr.closedToday
    : todayHours ? `${todayHours.openTime} – ${todayHours.closeTime}${todayHours.breakStart && todayHours.breakEnd ? ` (${fmt(tr.breakTime, { start: todayHours.breakStart, end: todayHours.breakEnd })})` : ""}`
    : `${settings.openTime} – ${settings.closeTime}`;
  return (
    <Page className="page">
      <Header title={settings?.spaName || "Sen Spa"} showBackIcon={false} />
      <div className="row" style={{ alignItems: "center", justifyContent: "flex-end", marginBottom: 10 }}>
        <LangSwitch />
      </div>
      <section className="hero">
        <span className="tag">{tr.heroTag}</span>
        <h1>{tr.heroTitle}</h1>
        <p style={{ opacity: .9, fontSize: 14 }}>{tr.heroLede}</p>
        <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
          <Button size="medium" style={{ background: "#fff", color: "var(--jade)" }} onClick={() => navigate("/booking")}>{tr.bookNow}</Button>
          <Button size="medium" variant="tertiary" style={{ color: "#fff" }} onClick={followSpaOA}>{tr.followOA}</Button>
        </div>
      </section>
      <div className="row" style={{ alignItems: "baseline" }}>
        <h2 className="h2">{tr.featured}</h2>
        <button type="button" className="link" onClick={() => navigate("/services")}>{tr.seeAll} ›</button>
      </div>
      <ServiceList limit={4} />
      <div style={{ marginTop: 16 }}>
        {settingsState === "error" && !settings ? <ErrorCard onRetry={reloadSettings} /> : !settings ? <Skeleton rows={1} height={120} /> : (
          <div className="card">
            <div className="row"><span className="muted">{tr.hours} · {tr.today}</span><b className={todayHours?.closed ? "text-bad" : ""}>{hoursText}</b></div>
            <div className="row" style={{ marginTop: 6 }}><span className="muted">{tr.address}</span><span style={{ textAlign: "right" }}>{settings.address}</span></div>
            <div className="row" style={{ marginTop: 6 }}><span className="muted">{tr.hotline}</span><button type="button" className="link" style={{ fontWeight: 600 }} onClick={() => callHotline(settings.hotline)}>{settings.hotline}</button></div>
            <Button fullWidth variant="secondary" size="small" style={{ marginTop: 10 }} onClick={chatWithOA}>Chat Zalo</Button>
          </div>
        )}
      </div>
    </Page>
  );
}
