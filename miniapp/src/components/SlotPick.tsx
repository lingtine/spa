import { useEffect, useMemo, useRef, useState } from "react";
import { api, isClosedDay, spaToday, weekdayOf, type Slot } from "../api";
import { useStore } from "../store";
import { dateLabel } from "../i18n";
import { Skeleton } from "./States";

const pad = (n: number) => String(n).padStart(2, "0");
/** `n` consecutive dates starting today (spa time). */
export function nextDays(n: number) {
  const out: string[] = [];
  const base = new Date(Date.now() + 7 * 3600_000);
  for (let i = 0; i < n; i++) { const d = new Date(base.getTime() + i * 86400_000); out.push(`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`); }
  return out;
}

/** Day strip + time grid for one service (and optionally one therapist). */
export default function SlotPick({ serviceId, staffId, date, onDate, start, onStart, addons, extraMin }: {
  serviceId: string; staffId?: string | null; date: string; onDate: (d: string) => void; start: string | null; onStart: (s: string) => void;
  /** Add-ons lengthen the slot: chosen ids (new booking) or stored minutes (rescheduling). */
  addons?: string; extraMin?: number;
}) {
  const { tr, lang, settings } = useStore();
  // Server accepts today … today + maxAdvanceDays (inclusive).
  const dayCount = (settings?.maxAdvanceDays ?? 13) + 1;
  const days = useMemo(() => nextDays(dayCount), [dayCount]);
  const closed = (d: string) => isClosedDay(settings, d);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const strip = useRef<HTMLDivElement>(null);

  // Keep the selection on a bookable day: move off past/closed/out-of-range dates.
  useEffect(() => {
    if (date < spaToday().date || !days.includes(date) || closed(date)) {
      const first = days.find((d) => !closed(d));
      if (first && first !== date) onDate(first);
    }
  }, [days, settings, date]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { strip.current?.querySelector(".day.on")?.scrollIntoView({ inline: "center", block: "nearest" }); }, [date]);

  useEffect(() => {
    let alive = true;
    setSlots(null); setFailed(false);
    api.availability(date, serviceId, staffId, { addons, extraMin }).then((r) => {
      if (!alive) return;
      if (!r.ok) { setFailed(true); setSlots([]); return; }
      setSlots(r.data.closed ? [] : r.data.slots);
    });
    return () => { alive = false; };
  }, [date, serviceId, staffId, reload, addons, extraMin]);
  const open = slots?.filter((s) => s.available).length ?? 0;
  return (
    <>
      <h2 className="h2">{tr.pickDate}</h2>
      <div className="days" ref={strip}>{days.map((d) => {
        const [, , dd] = d.split("-");
        const off = closed(d);
        return (
          <button type="button" key={d} disabled={off} className={`day ${d === date ? "on" : ""} ${off ? "off" : ""}`} onClick={() => onDate(d)}>
            {tr.dow[weekdayOf(d)]}<b>{Number(dd)}</b>{off && <small>{tr.dayClosed}</small>}
          </button>
        );
      })}</div>
      <h2 className="h2">{tr.pickTime} <span className="muted">· {dateLabel(date, lang)}</span></h2>
      {slots === null ? <Skeleton rows={2} height={44} /> : failed ? (
        <div className="card state-card"><div className="err" style={{ marginTop: 0 }}>{tr.loadError}</div><button type="button" className="link" onClick={() => setReload((n) => n + 1)}>{tr.retry}</button></div>
      ) : open === 0 ? <div className="card muted">{tr.noSlots}</div> : (
        <div className="slots">{slots.map((s) => <button type="button" key={s.start} className={`slot ${start === s.start ? "on" : ""}`} disabled={!s.available} onClick={() => onStart(s.start)}>{s.start}</button>)}</div>
      )}
    </>
  );
}
