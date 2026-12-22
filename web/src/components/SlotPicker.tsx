"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { formatDateLong } from "@/lib/time";
import { weekdayOf } from "@/lib/client-format";
import Calendar from "./Calendar";

export type Slot = { start: string; end: string; available: boolean; remaining: number; staffIds?: string[] };

export function todayStr() {
  return new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
}

export function addDaysStr(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** First date from `from` (default today) that is not a weekly closed day and within the booking horizon. */
export function firstOpenDate(closedWeekdays: number[] = [], maxAdvanceDays?: number, from = todayStr()): string {
  const today = todayStr();
  const start = from < today ? today : from;
  const last = maxAdvanceDays ? addDaysStr(today, maxAdvanceDays) : addDaysStr(today, 365);
  if (closedWeekdays.length >= 7) return start;
  for (let d = start; d <= last; d = addDaysStr(d, 1)) if (!closedWeekdays.includes(weekdayOf(d))) return d;
  return start;
}

const PROBE_LIMIT = 14;

async function fetchSlots(date: string, serviceId: string, staffId?: string | null, extra?: Extra): Promise<{ slots: Slot[]; closed: boolean }> {
  const qs = new URLSearchParams({ date, serviceId, ...(staffId ? { staffId } : {}), ...(extra?.addons ? { addons: extra.addons } : {}), ...(extra?.extraMin ? { extraMin: String(extra.extraMin) } : {}) });
  const r = await fetch(`/api/availability?${qs}`);
  if (!r.ok) throw new Error(String(r.status));
  const d = (await r.json().catch(() => ({}))) as { slots?: Slot[]; closed?: boolean };
  return { slots: d.slots || [], closed: !!d.closed };
}

/** Add-ons lengthen the slot: chosen ids (new booking) or stored minutes (rescheduling). */
type Extra = { addons?: string; extraMin?: number };

/** Date calendar + time grid backed by /api/availability. Used by the wizard and by rescheduling. */
export default function SlotPicker({ serviceId, staffId, date, onDate, start, onStart, locale, maxAdvanceDays, closedWeekdays = [], hotline, addons, extraMin }: {
  serviceId: string; staffId?: string | null; date: string; onDate: (d: string) => void; start: string | null; onStart: (s: string) => void;
  locale: string; maxAdvanceDays?: number; closedWeekdays?: number[]; hotline?: string;
} & Extra) {
  const t = useTranslations("booking");
  const c = useTranslations("common");
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [closed, setClosed] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [probing, setProbing] = useState(false);
  const [probeFailed, setProbeFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setSlots(null); setLoadError(false); setProbeFailed(false);
    fetchSlots(date, serviceId, staffId, { addons, extraMin })
      .then((d) => { if (alive) { setSlots(d.slots); setClosed(d.closed); } })
      .catch(() => { if (alive) { setSlots([]); setLoadError(true); } });
    return () => { alive = false; };
  }, [date, serviceId, staffId, addons, extraMin]);

  const today = todayStr();
  const max = maxAdvanceDays ? addDaysStr(today, maxAdvanceDays) : undefined;

  async function findNearest() {
    setProbing(true); setProbeFailed(false);
    let d = date; let requests = 0;
    try {
      while (requests < PROBE_LIMIT) {
        d = addDaysStr(d, 1);
        if (max && d > max) break;
        if (closedWeekdays.length < 7 && closedWeekdays.includes(weekdayOf(d))) continue;
        requests++;
        const r = await fetchSlots(d, serviceId, staffId, { addons, extraMin }).catch(() => null);
        if (r && !r.closed && r.slots.some((s) => s.available)) { onDate(d); return; }
      }
      setProbeFailed(true);
    } finally {
      setProbing(false);
    }
  }

  const availableCount = slots?.filter((s) => s.available).length ?? 0;
  return (
    <div className="grid gap-6 md:grid-cols-[320px_1fr]">
      <div>
        <h2 className="text-lg font-semibold">{t("pickDate")}</h2>
        <Calendar value={date} onChange={onDate} locale={locale} min={today} max={max} closedWeekdays={closedWeekdays} />
      </div>
      <div>
        <h2 className="text-lg font-semibold">{t("pickTime")}</h2>
        <div className="mt-1 text-sm text-muted" aria-live="polite">
          {formatDateLong(date, locale)}{slots && !closed && !loadError ? ` · ${t("slotsLeft", { n: availableCount })}` : ""}
        </div>
        {slots === null ? <div className="mt-4 text-sm text-muted" role="status">{c("loading")}</div>
          : loadError ? <div className="mt-4 rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad" role="alert">{t("err.generic", { phone: hotline ?? "" })}</div>
          : closed || availableCount === 0 ? (
            <div className="mt-4 rounded-xl bg-jade-soft px-4 py-3 text-sm">
              <p>{t("noSlots")}</p>
              <button type="button" className="btn-outline mt-3" onClick={findNearest} disabled={probing}>{probing ? t("searchingFree") : t("nearestFree")}</button>
              {probeFailed && <p className="mt-2 text-sm" role="status">{t("noFreeFound", { n: PROBE_LIMIT, phone: hotline ?? "" })}</p>}
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {slots.map((s) => (
                <button key={s.start} type="button" disabled={!s.available} onClick={() => onStart(s.start)}
                  aria-pressed={start === s.start} aria-label={!s.available ? t("fullSlot", { time: s.start }) : undefined}
                  className={`tabular flex min-h-11 flex-col items-center justify-center rounded-xl border px-2 py-2 text-sm font-medium transition ${start === s.start ? "border-jade bg-jade text-white" : s.available ? "border-line bg-jade-soft hover:border-jade" : "cursor-not-allowed border-dashed border-line text-muted"}`}>
                  <span className={s.available ? "" : "line-through"}>{s.start}</span>
                  {!s.available && <span className="text-[11px] font-normal leading-tight" aria-hidden="true">{t("full")}</span>}
                </button>
              ))}
            </div>
          )}
      </div>
    </div>
  );
}
