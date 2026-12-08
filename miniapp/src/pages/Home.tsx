import { Page, Button, useNavigate } from "zmp-ui";
import { useStore } from "../store";
import ServiceItem from "../components/ServiceItem";
import LangSwitch from "../components/LangSwitch";
import { followSpaOA, chatWithOA } from "../zalo";

export default function Home() {
  const { tr, services, settings } = useStore();
  const navigate = useNavigate();
  return (
    <Page className="page">
      <div className="row" style={{ alignItems: "center", marginBottom: 10 }}>
        <div style={{ fontWeight: 800, fontSize: 20, color: "var(--jade)" }}>{settings?.spaName || "Sen Spa"}</div>
        <LangSwitch />
      </div>
      <section className="hero">
        <span className="tag">{tr.heroTag}</span>
        <h1>{tr.heroTitle}</h1>
        <p style={{ opacity: .9, fontSize: 14 }}>{tr.heroLede}</p>
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <Button size="medium" style={{ background: "#fff", color: "var(--jade)" }} onClick={() => navigate("/booking")}>{tr.bookNow}</Button>
          <Button size="medium" variant="tertiary" style={{ color: "#fff" }} onClick={followSpaOA}>{tr.followOA}</Button>
        </div>
      </section>
      <div className="row" style={{ alignItems: "baseline" }}>
        <h2 className="h2">{tr.featured}</h2>
        <button type="button" className="muted" style={{ color: "var(--jade)" }} onClick={() => navigate("/services")}>{tr.seeAll} ›</button>
      </div>
      {services.slice(0, 4).map((s) => <ServiceItem key={s.id} s={s} />)}
      {settings && (
        <div className="card" style={{ marginTop: 16 }}>
          <div className="row"><span className="muted">{tr.hours}</span><b>{settings.openTime} – {settings.closeTime}</b></div>
          <div className="row" style={{ marginTop: 6 }}><span className="muted">{tr.address}</span><span style={{ textAlign: "right" }}>{settings.address}</span></div>
          <div className="row" style={{ marginTop: 6 }}><span className="muted">{tr.hotline}</span><a href={`tel:${settings.hotline.replace(/\s/g, "")}`} style={{ color: "var(--jade)", fontWeight: 600 }}>{settings.hotline}</a></div>
          <Button fullWidth variant="secondary" size="small" style={{ marginTop: 10 }} onClick={chatWithOA}>Chat Zalo</Button>
        </div>
      )}
    </Page>
  );
}
