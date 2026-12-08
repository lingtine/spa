import { useNavigate } from "zmp-ui";
import type { Service } from "../api";
import { vnd } from "../i18n";
import { useStore } from "../store";

export default function ServiceItem({ s, onPick }: { s: Service; onPick?: (s: Service) => void }) {
  const { tr } = useStore();
  const navigate = useNavigate();
  return (
    <button type="button" className="card row" style={{ width: "100%", textAlign: "left" }} onClick={() => (onPick ? onPick(s) : navigate(`/services/${s.slug}`))}>
      <div>
        <div className="muted">{tr.category[s.category] || s.category}</div>
        <div style={{ fontWeight: 600 }}>{s.name}</div>
        <div className="muted">{s.durationMin} {tr.min}</div>
      </div>
      <div className="price">{vnd(s.price)}</div>
    </button>
  );
}
