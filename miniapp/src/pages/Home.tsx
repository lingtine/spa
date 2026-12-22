import { Page, Header, Icon, useNavigate } from "zmp-ui";
import { useStore } from "../store";
import { spaToday } from "../api";
import { fmt } from "../i18n";
import LangSwitch from "../components/LangSwitch";
import { ErrorCard, Skeleton } from "../components/States";
import { ServiceTile } from "../components/ServiceItem";
import ServiceArt from "../components/ServiceArt";
import { followSpaOA, chatWithOA, callHotline, openMaps } from "../zalo";

export default function Home() {
  const { tr, settings, settingsState, reloadSettings, services, servicesState, reloadServices } = useStore();
  const navigate = useNavigate();
  const todayHours = settings?.weekHours?.find((h) => h.weekday === spaToday().weekday);
  const hoursText = !settings ? "" : todayHours?.closed ? tr.closedToday
    : todayHours ? `${todayHours.openTime} – ${todayHours.closeTime}${todayHours.breakStart && todayHours.breakEnd ? ` (${fmt(tr.breakTime, { start: todayHours.breakStart, end: todayHours.breakEnd })})` : ""}`
    : `${settings.openTime} – ${settings.closeTime}`;
  const cats = [...new Set(services.map((s) => s.category))];
  const quick = [
    { icon: "zi-calendar", label: tr.book, run: () => navigate("/booking") },
    { icon: "zi-call", label: tr.callSpa, run: () => settings?.hotline && callHotline(settings.hotline) },
    { icon: "zi-chat", label: "Chat Zalo", run: chatWithOA },
    { icon: "zi-location", label: tr.directions, run: () => settings?.address && openMaps(settings.address) },
  ] as const;

  return (
    <Page className="page home">
      <Header title={settings?.spaName || "Sen Spa"} showBackIcon={false} />

      <section className="hero">
        <svg className="hero-lotus" viewBox="0 0 200 160" aria-hidden="true">
          <path d="M100 20c22 26 22 62 0 92-22-30-22-66 0-92z" fill="#fff" opacity=".22" />
          <path d="M100 112c-10-34-36-58-74-62 6 38 36 60 74 62z" fill="#fff" opacity=".16" />
          <path d="M100 112c10-34 36-58 74-62-6 38-36 60-74 62z" fill="#fff" opacity=".16" />
        </svg>
        <div className="hero-top">
          <span className="tag">{tr.heroTag}</span>
          <LangSwitch dark />
        </div>
        <h1>{tr.heroTitle}</h1>
        <p>{tr.heroLede}</p>
        <button type="button" className="btn-light" onClick={() => navigate("/booking")}>{tr.bookNow}</button>
        <button type="button" className="hero-oa" onClick={followSpaOA}><Icon icon="zi-notif" size={16} /> {tr.followOA}</button>
      </section>

      <nav className="quick" aria-label={tr.home}>
        {quick.map((q) => (
          <button key={q.icon} type="button" onClick={q.run}>
            <span className="quick-ic"><Icon icon={q.icon} size={22} /></span>
            <span>{q.label}</span>
          </button>
        ))}
      </nav>

      {cats.length > 1 && (
        <>
          <h2 className="h2">{tr.browse}</h2>
          <div className="cats">
            {cats.map((c) => (
              <button key={c} type="button" className="cat" onClick={() => navigate(`/services?cat=${c}`)}>
                <ServiceArt category={c} id={`c-${c}`} className="cat-art" />
                <span>{tr.category[c] || c}</span>
              </button>
            ))}
          </div>
        </>
      )}

      <div className="section-head">
        <h2 className="h2">{tr.featured}</h2>
        <button type="button" className="link" onClick={() => navigate("/services")}>{tr.seeAll} ›</button>
      </div>
      {services.length === 0
        ? (servicesState === "error" ? <ErrorCard onRetry={reloadServices} /> : <div className="rail"><div className="skeleton tile-skel" /><div className="skeleton tile-skel" /></div>)
        : <div className="rail">{services.slice(0, 6).map((s) => <ServiceTile key={s.id} s={s} />)}</div>}

      <h2 className="h2">{tr.visitUs}</h2>
      {settingsState === "error" && !settings ? <ErrorCard onRetry={reloadSettings} /> : !settings ? <Skeleton rows={1} height={150} /> : (
        <div className="card info">
          <div className="info-row">
            <span className="info-ic"><Icon icon="zi-clock-1" size={18} /></span>
            <span><span className="muted">{tr.hours} · {tr.today}</span><b className={todayHours?.closed ? "text-bad" : ""}>{hoursText}</b></span>
          </div>
          <button type="button" className="info-row" onClick={() => openMaps(settings.address)}>
            <span className="info-ic"><Icon icon="zi-location" size={18} /></span>
            <span><span className="muted">{tr.address}</span><b>{settings.address}</b></span>
            <Icon icon="zi-chevron-right" size={18} className="svc-go" />
          </button>
          <button type="button" className="info-row" onClick={() => callHotline(settings.hotline)}>
            <span className="info-ic"><Icon icon="zi-call" size={18} /></span>
            <span><span className="muted">{tr.hotline}</span><b className="link-ink">{settings.hotline}</b></span>
            <Icon icon="zi-chevron-right" size={18} className="svc-go" />
          </button>
        </div>
      )}
    </Page>
  );
}
