import { Icon, useNavigate } from "zmp-ui";
import type { Service } from "../api";
import { vnd } from "../i18n";
import { useStore } from "../store";
import ServiceArt, { categoryInk } from "./ServiceArt";

/** List row: artwork thumbnail, category, name, duration, price. */
export default function ServiceItem({ s, onPick, selected = false }: { s: Service; onPick?: (s: Service) => void; selected?: boolean }) {
  const { tr } = useStore();
  const navigate = useNavigate();
  return (
    <button type="button" className={`svc ${selected ? "on" : ""}`} onClick={() => (onPick ? onPick(s) : navigate(`/services/${s.slug}`))}>
      <ServiceArt category={s.category} id={s.id} imageUrl={s.imageUrl} className="svc-thumb" />
      <span className="svc-body">
        <span className="svc-cat" style={{ color: categoryInk(s.category) }}>{tr.category[s.category] || s.category}</span>
        <span className="svc-name">{s.name}</span>
        <span className="svc-meta">
          <span><Icon icon="zi-clock-1" size={14} /> {s.durationMin} {tr.min}</span>
          <span className="price">{vnd(s.price)}</span>
        </span>
      </span>
      <Icon icon="zi-chevron-right" size={18} className="svc-go" />
    </button>
  );
}

/** Featured card for the horizontal rail on Home. */
export function ServiceTile({ s }: { s: Service }) {
  const { tr } = useStore();
  const navigate = useNavigate();
  return (
    <button type="button" className="tile" onClick={() => navigate(`/services/${s.slug}`)}>
      <ServiceArt category={s.category} id={`t-${s.id}`} imageUrl={s.imageUrl} className="tile-art" />
      <span className="tile-body">
        <span className="svc-name">{s.name}</span>
        <span className="svc-meta"><span>{s.durationMin} {tr.min}</span><span className="price">{vnd(s.price)}</span></span>
      </span>
    </button>
  );
}
