// Pure helpers that turn the weekly BusinessHours rows into short, readable lines
// ("T2 – T7: 09:00 – 21:00", "CN: Nghỉ") and schema.org opening hours.
import type { WeekHours } from "./client-settings";

export type HoursGroup = { days: number[]; closed: boolean; open: string; close: string };

/** Monday-first order (weekday 0 = Sunday, as stored). */
const ORDER = [1, 2, 3, 4, 5, 6, 0];

/** Missing rows fall back to the spa-wide open/close. */
export function fillWeek(rows: WeekHours[], fallback: { openTime: string; closeTime: string }): WeekHours[] {
  return ORDER.map((weekday) => rows.find((r) => r.weekday === weekday) ?? { weekday, closed: false, openTime: fallback.openTime, closeTime: fallback.closeTime, breakStart: null, breakEnd: null });
}

/** Groups consecutive days (Mon → Sun) that share the same hours. */
export function groupHours(rows: WeekHours[], fallback: { openTime: string; closeTime: string }): HoursGroup[] {
  const groups: HoursGroup[] = [];
  for (const d of fillWeek(rows, fallback)) {
    const last = groups.at(-1);
    const same = last && last.closed === d.closed && (d.closed || (last.open === d.openTime && last.close === d.closeTime));
    if (same) last.days.push(d.weekday);
    else groups.push({ days: [d.weekday], closed: d.closed, open: d.openTime, close: d.closeTime });
  }
  return groups;
}

export function openEveryDay(groups: HoursGroup[]): boolean {
  return groups.every((g) => !g.closed);
}

export function isOpenOn(rows: WeekHours[], weekday: number): boolean {
  const r = rows.find((x) => x.weekday === weekday);
  return r ? !r.closed : true;
}

const VI = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function dayLabel(weekday: number, locale: string): string {
  return (locale === "en" ? EN : VI)[weekday];
}

export function daysLabel(days: number[], locale: string): string {
  if (days.length === 7) return locale === "en" ? "Every day" : "Tất cả các ngày";
  if (days.length === 1) return dayLabel(days[0], locale);
  return `${dayLabel(days[0], locale)} – ${dayLabel(days.at(-1)!, locale)}`;
}

const SCHEMA_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** schema.org OpeningHoursSpecification for the open groups. */
export function openingHoursSpec(groups: HoursGroup[]) {
  return groups
    .filter((g) => !g.closed)
    .map((g) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: g.days.map((d) => SCHEMA_DAYS[d]), opens: g.open, closes: g.close }));
}
