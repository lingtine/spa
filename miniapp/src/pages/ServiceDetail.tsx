import { Page, Header, Button, useNavigate } from "zmp-ui";
import { useParams } from "react-router-dom";
import { useStore } from "../store";
import { vnd } from "../i18n";

export default function ServiceDetail() {
  const { slug } = useParams();
  const { tr, services } = useStore();
  const navigate = useNavigate();
  const s = services.find((x) => x.slug === slug);
  if (!s) return <Page className="page"><Header title="…" /></Page>;
  return (
    <Page className="page">
      <Header title={s.name} />
      <div className="card" style={{ marginTop: 8 }}>
        <div className="muted">{tr.category[s.category] || s.category}</div>
        <div className="h1">{s.name}</div>
        <div className="row" style={{ marginTop: 8 }}>
          <div><div className="muted">{tr.step1}</div><div className="price" style={{ fontSize: 22 }}>{vnd(s.price)}</div></div>
          <div><div className="muted">{tr.step2}</div><div style={{ fontSize: 22, fontWeight: 700 }}>{s.durationMin} {tr.min}</div></div>
        </div>
        <p style={{ marginTop: 12, lineHeight: 1.6 }}>{s.description}</p>
      </div>
      <div className="sticky"><Button fullWidth onClick={() => navigate(`/booking?service=${s.id}`)}>{tr.bookThis}</Button></div>
    </Page>
  );
}
