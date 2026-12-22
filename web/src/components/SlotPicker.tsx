"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { formatDateLong } from "@/lib/time";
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

/** Date calendar + time grid backed by /api/availability. Used by the wizard and by rescheduling. */
export default function SlotPicker({ serviceId, staffId, date, onDate, start, onStart, locale, maxAdvanceDays }: {
  serviceId: string; staffId?: string | null; date: string; onDate: (d: string) => void; start: string | null; onStart: (s: string) => void; locale: string; maxAdvanceDays?: number;
}) {
  const t = useTranslations("booking");
  const c = useTranslations("common");
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    let alive = true;
    setSlots(null);
    const qs = new URLSearchParams({ date, serviceId, ...(staffId ? { staffId } : {}) });
    fetch(`/api/availability?${qs}`)
      .then((r) => r.json() as Promise<{ slots?: Slot[]; closed?: boolean }>)
      .then((d) => { if (alive) { setSlots(d.slots || []); setClosed(!!d.closed); } })
      .catch(() => alive && setSlots([]));
    return () => { alive = false; };
  }, [date, serviceId, staffId]);

  const availableCount = slots?.filter((s) => s.available).length ?? 0;
  const today = todayStr();
  return (
    <div className="grid gap-6 md:grid-cols-[320px_1fr]">
      <div>
        <h2 className="text-lg font-semibold">{t("pickDate")}</h2>
        <Calendar value={date} onChange={onDate} locale={locale} min={today} max={maxAdvanceDays ? addDaysStr(today, maxAdvanceDays) : undefined} />
      </div>
      <div>
        <h2 className="text-lg font-semibold">{t("pickTime")}</h2>
        <div className="mt-1 text-sm text-muted">
          {formatDateLong(date, locale)}{slots && !closed ? ` · ${t("slotsLeft", { n: availableCount })}` : ""}
        </div>
        {slots === null ? <div className="mt-4 text-sm text-muted">{c("loading")}</div>
          : closed || availableCount === 0 ? <div className="mt-4 rounded-xl bg-jade-soft px-4 py-3 text-sm">{t("noSlots")}</div>
          : (
            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {slots.map((s) => (
                <button key={s.start} type="button" disabled={!s.available} onClick={() => onStart(s.start)}
                  title={!s.available ? t("full") : undefined}
                  className={`tabular rounded-xl border px-2 py-2.5 text-sm font-medium transition ${start === s.start ? "border-jade bg-jade text-white" : s.available ? "border-line bg-jade-soft hover:border-jade" : "border-dashed border-line text-muted/60 line-through"}`}>
                  {s.start}
                </button>
              ))}
            </div>
          )}
      </div>
    </div>
  );
}
