import { Page, Header, Button, useNavigate } from "zmp-ui";
import { useParams } from "react-router-dom";
import { useStore } from "../store";
import { vnd } from "../i18n";
import { ErrorCard, Skeleton } from "../components/States";
import ServiceArt, { categoryInk } from "../components/ServiceArt";
import { Icon } from "zmp-ui";

export default function ServiceDetail() {
  const { slug } = useParams();
  const { tr, services, servicesState, reloadServices } = useStore();
  const navigate = useNavigate();
  const s = services.find((x) => x.slug === slug);
  if (!s) {
    return (
      <Page className="page">
        <Header title={servicesState === "ok" ? tr.serviceNotFound : tr.services} />
        {servicesState === "loading" ? <Skeleton rows={1} height={220} />
          : servicesState === "error" ? <ErrorCard onRetry={reloadServices} />
          : (
            <div className="card state-card">
              <b>{tr.serviceNotFound}</b>
              <div className="muted" style={{ marginTop: 4 }}>{tr.serviceNotFoundLede}</div>
              <Button size="small" style={{ marginTop: 10 }} onClick={() => navigate("/services", { replace: true })}>{tr.otherServices}</Button>
            </div>
          )}
      </Page>
    );
  }
  return (
    <Page className="page has-sticky">
      <Header title={s.name} />
      <ServiceArt category={s.category} id={`d-${s.id}`} imageUrl={s.imageUrl} className="detail-art" />
      <div className="card detail">
        <div className="svc-cat" style={{ color: categoryInk(s.category) }}>{tr.category[s.category] || s.category}</div>
        <div className="h1">{s.name}</div>
        <div className="facts">
          <div><span className="muted">{tr.price}</span><b className="price">{vnd(s.price)}</b></div>
          <div><span className="muted">{tr.duration}</span><b><Icon icon="zi-clock-1" size={16} /> {s.durationMin} {tr.min}</b></div>
        </div>
      </div>
      {(s.addons ?? []).length > 0 && (
        <div className="card" style={{ marginTop: 12 }}>
          <div className="card-title">{tr.addonsAvail}</div>
          {(s.addons ?? []).map((a) => (
            <div key={a.id} className="row" style={{ marginTop: 6, fontSize: 14 }}>
              <span>+ {a.name} <span className="muted">· {a.durationMin} {tr.min}</span></span>
              <span className="price">{vnd(a.price)}</span>
            </div>
          ))}
        </div>
      )}
      {s.description && (
        <div className="card" style={{ marginTop: 12 }}>
          <div className="card-title">{tr.aboutService}</div>
          <p className="prose">{s.description}</p>
        </div>
      )}
      <div className="sticky"><Button fullWidth onClick={() => navigate(`/booking?service=${s.id}`)}>{tr.bookThis}</Button></div>
    </Page>
  );
}
