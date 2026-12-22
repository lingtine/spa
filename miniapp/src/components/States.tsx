import { Button } from "zmp-ui";
import { useStore } from "../store";
import { fmt } from "../i18n";
import { callHotline } from "../zalo";
import ServiceItem from "./ServiceItem";

export function Skeleton({ rows = 3, height = 64 }: { rows?: number; height?: number }) {
  return <>{Array.from({ length: rows }, (_, i) => <div key={i} className="skeleton" style={{ height }} />)}</>;
}

export function ErrorCard({ text, onRetry }: { text?: string; onRetry: () => void }) {
  const { tr } = useStore();
  return (
    <div className="card state-card">
      <div className="err" style={{ marginTop: 0 }}>{text || tr.loadError}</div>
      <Button size="small" variant="secondary" style={{ marginTop: 10 }} onClick={onRetry}>{tr.retry}</Button>
    </div>
  );
}

/** Services list with skeleton / error+retry / empty states. */
export function ServiceList({ limit, category }: { limit?: number; category?: string }) {
  const { tr, services, servicesState, reloadServices } = useStore();
  if (services.length === 0) {
    if (servicesState === "loading") return <Skeleton rows={limit ? Math.min(limit, 3) : 4} />;
    if (servicesState === "error") return <ErrorCard onRetry={reloadServices} />;
    return <div className="card muted">{tr.noServices}</div>;
  }
  const list = (category ? services.filter((s) => s.category === category) : services).slice(0, limit);
  return <>{list.map((s) => <ServiceItem key={s.id} s={s} />)}</>;
}

/** Tappable hotline: Zalo dialer / tel:. Renders nothing until settings are loaded. */
export function HotlineButton({ label, small = true }: { label?: string; small?: boolean }) {
  const { tr, settings } = useStore();
  if (!settings?.hotline) return null;
  return (
    <Button size={small ? "small" : "medium"} variant="secondary" onClick={() => callHotline(settings.hotline)}>
      {label ?? fmt(tr.callHotline, { hotline: settings.hotline })}
    </Button>
  );
}
