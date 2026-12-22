import { Icon } from "zmp-ui";
import type { Booking } from "../api";
import { fmt, type Dict, type Lang } from "../i18n";

const pad = (n: number) => String(n).padStart(2, "0");
const ym = (d: string) => d.slice(0, 7);
export function shiftMonth(month: string, by: number) {
  const [y, m] = month.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}`;
}

/** Month grid (Monday first) with a dot per booking, coloured by status. */
export default function BookingCalendar({ bookings, month, onMonth, selected, onSelect, today, tr, lang }: {
  bookings: Booking[]; month: string; onMonth: (m: string) => void; selected: string; onSelect: (d: string) => void; today: string; tr: Dict; lang: Lang;
}) {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7;
  const byDate = new Map<string, Booking[]>();
  for (const b of bookings) if (ym(b.date) === month) byDate.set(b.date, [...(byDate.get(b.date) ?? []), b]);
  const title = lang === "en"
    ? fmt(tr.monthLabel, { month: first.toLocaleString("en", { month: "long", timeZone: "UTC" }), y })
    : fmt(tr.monthLabel, { m, y });
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${pad(i + 1)}`)];

  return (
    <div className="card cal">
      <div className="cal-head">
        <button type="button" className="cal-nav" aria-label="‹" onClick={() => onMonth(shiftMonth(month, -1))}><Icon icon="zi-chevron-left" /></button>
        <b>{title}</b>
        <button type="button" className="cal-nav" aria-label="›" onClick={() => onMonth(shiftMonth(month, 1))}><Icon icon="zi-chevron-right" /></button>
      </div>
      <div className="cal-grid cal-dow">{[1, 2, 3, 4, 5, 6, 0].map((w) => <span key={w}>{tr.dow[w]}</span>)}</div>
      <div className="cal-grid">
        {cells.map((d, i) => {
          if (!d) return <span key={`e${i}`} />;
          const list = byDate.get(d) ?? [];
          return (
            <button key={d} type="button" onClick={() => onSelect(d)} aria-pressed={d === selected}
              className={`cal-day ${d === selected ? "on" : ""} ${d === today ? "today" : ""} ${d < today ? "past" : ""}`}>
              {Number(d.slice(8))}
              <span className="cal-dots">{list.slice(0, 3).map((b) => <i key={b.code} className={`dot ${b.status}`} />)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
