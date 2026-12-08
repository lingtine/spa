"use client";
import { useState } from "react";

const MONTHS: Record<string, string[]> = {
  vi: ["Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6", "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};
const DOW: Record<string, string[]> = { vi: ["T2", "T3", "T4", "T5", "T6", "T7", "CN"], en: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] };

function pad(n: number) { return String(n).padStart(2, "0"); }

export default function Calendar({ value, onChange, locale, min, max }: { value: string; onChange: (d: string) => void; locale: string; min?: string; max?: string }) {
  const [y0, m0] = value.split("-").map(Number);
  const [view, setView] = useState({ y: y0, m: m0 - 1 });
  const first = new Date(Date.UTC(view.y, view.m, 1));
  const offset = (first.getUTCDay() + 6) % 7; // Monday first
  const days = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => `${view.y}-${pad(view.m + 1)}-${pad(i + 1)}`)];
  const prev = () => setView((v) => (v.m === 0 ? { y: v.y - 1, m: 11 } : { y: v.y, m: v.m - 1 }));
  const next = () => setView((v) => (v.m === 11 ? { y: v.y + 1, m: 0 } : { y: v.y, m: v.m + 1 }));
  const months = MONTHS[locale] || MONTHS.vi;
  const dow = DOW[locale] || DOW.vi;
  return (
    <div className="card mt-3 p-3">
      <div className="flex items-center justify-between">
        <button type="button" onClick={prev} className="btn-ghost px-2 py-1" aria-label="prev">‹</button>
        <div className="text-sm font-semibold">{months[view.m]} {view.y}</div>
        <button type="button" onClick={next} className="btn-ghost px-2 py-1" aria-label="next">›</button>
      </div>
      <div className="mt-2 grid grid-cols-7 text-center text-xs text-muted">{dow.map((d) => <div key={d} className="py-1">{d}</div>)}</div>
      <div className="grid grid-cols-7 gap-1 text-center text-sm">
        {cells.map((d, i) => {
          if (!d) return <div key={`e${i}`} />;
          const disabled = (min && d < min) || (max && d > max);
          const selected = d === value;
          return (
            <button key={d} type="button" disabled={!!disabled} onClick={() => onChange(d)}
              className={`tabular aspect-square rounded-full text-sm ${selected ? "bg-jade font-semibold text-white" : disabled ? "text-muted/40" : "hover:bg-jade-soft"}`}>
              {Number(d.slice(-2))}
            </button>
          );
        })}
      </div>
    </div>
  );
}
