import { useEffect, useMemo, useState } from "react";
import { api, type Slot } from "../api";
import { useStore } from "../store";
import { dateLabel } from "../i18n";

const pad = (n: number) => String(n).padStart(2, "0");
export function nextDays(n: number) {
  const out: string[] = [];
  const base = new Date(Date.now() + 7 * 3600_000);
  for (let i = 0; i < n; i++) { const d = new Date(base.getTime() + i * 86400_000); out.push(`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`); }
  return out;
}

/** Day strip + time grid for one service (and optionally one therapist). */
export default function SlotPick({ serviceId, staffId, date, onDate, start, onStart, days: dayCount = 14 }: {
  serviceId: string; staffId?: string | null; date: string; onDate: (d: string) => void; start: string | null; onStart: (s: string) => void; days?: number;
}) {
  const { tr, lang } = useStore();
  const days = useMemo(() => nextDays(dayCount), [dayCount]);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  useEffect(() => {
    let alive = true;
    setSlots(null);
    api.availability(date, serviceId, staffId).then((r) => alive && setSlots(r.ok && !r.data.closed ? r.data.slots : []));
    return () => { alive = false; };
  }, [date, serviceId, staffId]);
  const open = slots?.filter((s) => s.available).length ?? 0;
  return (
    <>
      <h2 className="h2">{tr.pickDate}</h2>
      <div className="days">{days.map((d) => { const [, , dd] = d.split("-"); const dow = tr.dow[new Date(`${d}T00:00:00+07:00`).getUTCDay()]; return <button type="button" key={d} className={`day ${d === date ? "on" : ""}`} onClick={() => onDate(d)}>{dow}<b>{Number(dd)}</b></button>; })}</div>
      <h2 className="h2">{tr.pickTime} <span className="muted">· {dateLabel(date, lang)}</span></h2>
      {slots === null ? <div className="muted">…</div> : open === 0 ? <div className="card muted">{tr.noSlots}</div> : (
        <div className="slots">{slots.map((s) => <button type="button" key={s.start} className={`slot ${start === s.start ? "on" : ""}`} disabled={!s.available} onClick={() => onStart(s.start)}>{s.start}</button>)}</div>
      )}
    </>
  );
}
