"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { formatDateLong } from "@/lib/time";
import { weekdayOf } from "@/lib/client-format";

const MONTHS: Record<string, string[]> = {
  vi: ["Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6", "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};
const DOW: Record<string, string[]> = { vi: ["T2", "T3", "T4", "T5", "T6", "T7", "CN"], en: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] };

function pad(n: number) { return String(n).padStart(2, "0"); }

export default function Calendar({ value, onChange, locale, min, max, closedWeekdays = [] }: {
  value: string; onChange: (d: string) => void; locale: string; min?: string; max?: string; closedWeekdays?: number[];
}) {
  const t = useTranslations("calendar");
  const [y0, m0] = value.split("-").map(Number);
  const [view, setView] = useState({ y: y0, m: m0 - 1 });
  // Follow the selected date when it is changed from outside (e.g. "nearest open day").
  useEffect(() => { setView({ y: y0, m: m0 - 1 }); }, [y0, m0]);

  const first = new Date(Date.UTC(view.y, view.m, 1));
  const offset = (first.getUTCDay() + 6) % 7; // Monday first
  const days = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => `${view.y}-${pad(view.m + 1)}-${pad(i + 1)}`)];
  const monthKey = `${view.y}-${pad(view.m + 1)}`;
  const canPrev = !min || monthKey > min.slice(0, 7);
  const canNext = !max || monthKey < max.slice(0, 7);
  const prev = () => canPrev && setView((v) => (v.m === 0 ? { y: v.y - 1, m: 11 } : { y: v.y, m: v.m - 1 }));
  const next = () => canNext && setView((v) => (v.m === 11 ? { y: v.y + 1, m: 0 } : { y: v.y, m: v.m + 1 }));
  const months = MONTHS[locale] || MONTHS.vi;
  const dow = DOW[locale] || DOW.vi;
  const arrow = "btn-ghost h-10 w-10 p-0 text-lg";
  return (
    <div className="card mt-3 p-3">
      <div className="flex items-center justify-between">
        <button type="button" onClick={prev} disabled={!canPrev} className={arrow} aria-label={t("prevMonth")}>‹</button>
        <div className="text-sm font-semibold" aria-live="polite">{months[view.m]} {view.y}</div>
        <button type="button" onClick={next} disabled={!canNext} className={arrow} aria-label={t("nextMonth")}>›</button>
      </div>
      <div className="mt-2 grid grid-cols-7 text-center text-xs text-muted" aria-hidden="true">{dow.map((d) => <div key={d} className="py-1">{d}</div>)}</div>
      <div className="grid grid-cols-7 gap-0.5 text-center text-sm">
        {cells.map((d, i) => {
          if (!d) return <div key={`e${i}`} />;
          const outOfRange = (min && d < min) || (max && d > max);
          const closed = closedWeekdays.includes(weekdayOf(d));
          const disabled = !!outOfRange || closed;
          const selected = d === value;
          const label = [formatDateLong(d, locale), closed ? t("closed") : outOfRange ? t("unavailable") : null].filter(Boolean).join(", ");
          return (
            <button key={d} type="button" disabled={disabled} onClick={() => onChange(d)} aria-label={label} aria-pressed={selected}
              className={`tabular mx-auto flex aspect-square min-h-10 w-full min-w-10 items-center justify-center rounded-full text-sm ${selected ? "bg-jade font-semibold text-white" : closed && !outOfRange ? "cursor-not-allowed bg-line/40 text-muted line-through" : disabled ? "cursor-not-allowed text-muted opacity-50" : "hover:bg-jade-soft"}`}>
              {Number(d.slice(-2))}
            </button>
          );
        })}
      </div>
    </div>
  );
}
