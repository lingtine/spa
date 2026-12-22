import { Page, Header, Button, useNavigate } from "zmp-ui";
import { useParams } from "react-router-dom";
import { useStore } from "../store";
import { vnd } from "../i18n";
import { ErrorCard, Skeleton } from "../components/States";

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
      <div className="card" style={{ marginTop: 8 }}>
        <div className="muted">{tr.category[s.category] || s.category}</div>
        <div className="h1">{s.name}</div>
        <div className="row" style={{ marginTop: 8 }}>
          <div><div className="muted">{tr.price}</div><div className="price" style={{ fontSize: 22 }}>{vnd(s.price)}</div></div>
          <div><div className="muted">{tr.duration}</div><div style={{ fontSize: 22, fontWeight: 700 }}>{s.durationMin} {tr.min}</div></div>
        </div>
        <p style={{ marginTop: 12, lineHeight: 1.6, whiteSpace: "pre-line" }}>{s.description}</p>
      </div>
      <div className="sticky"><Button fullWidth onClick={() => navigate(`/booking?service=${s.id}`)}>{tr.bookThis}</Button></div>
    </Page>
  );
}
