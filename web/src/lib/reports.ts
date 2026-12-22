import { addDaysISO, toMin, weekdayOf, type DayHours } from "./scheduling/engine";

/** Inputs are plain rows so the maths is testable without a database. */
export type ReportBooking = {
  date: string; startTime: string; endTime: string; status: string;
  price: number; serviceId: string; serviceName: string; staffId: string | null;
};
export type ReportStaff = { id: string; name: string; shifts: { weekday: number; start: string; end: string }[]; timeOff: { date: string; start: string | null; end: string | null }[] };
export type ReportInput = {
  from: string;
  to: string;
  bookings: ReportBooking[];
  /** Active staff. Empty = capacity comes from rooms/beds. */
  staff: ReportStaff[];
  hours: (DayHours & { weekday: number })[];
  dayOffs: string[];
  /** Concurrent units when staff is not tracked (sum of room/bed quantities, or Setting.capacity). */
  units: number;
  reviews: { rating: number }[];
};

/** Occupies capacity: everything except cancelled bookings. */
const OCCUPYING = new Set(["PENDING", "CONFIRMED", "COMPLETED", "NO_SHOW"]);
const minutes = (b: { startTime: string; endTime: string }) => toMin(b.endTime) - toMin(b.startTime);

export function daysBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to && out.length < 366; d = addDaysISO(d, 1)) out.push(d);
  return out;
}

function openMinutes(h: DayHours | undefined) {
  if (!h || h.closed) return 0;
  let m = toMin(h.closeTime) - toMin(h.openTime);
  if (h.breakStart && h.breakEnd) m -= toMin(h.breakEnd) - toMin(h.breakStart);
  return Math.max(0, m);
}

/** A therapist's working minutes on one date: shifts clipped to opening hours, minus lunch break and time off. */
function staffMinutes(s: ReportStaff, date: string, h: DayHours | undefined) {
  if (!h || h.closed) return 0;
  const wd = weekdayOf(date);
  const off = s.timeOff.filter((t) => t.date === date);
  if (off.some((t) => !t.start || !t.end)) return 0;
  const open = toMin(h.openTime);
  const close = toMin(h.closeTime);
  let total = 0;
  for (const sh of s.shifts.filter((x) => x.weekday === wd)) {
    const a = Math.max(open, toMin(sh.start));
    const b = Math.min(close, toMin(sh.end));
    if (b <= a) continue;
    total += b - a;
    if (h.breakStart && h.breakEnd) total -= Math.max(0, Math.min(b, toMin(h.breakEnd)) - Math.max(a, toMin(h.breakStart)));
  }
  for (const t of off) total -= Math.max(0, toMin(t.end!) - toMin(t.start!));
  return Math.max(0, total);
}

export function buildReport(input: ReportInput) {
  const days = daysBetween(input.from, input.to);
  const hoursOf = (date: string) => input.hours.find((h) => h.weekday === weekdayOf(date));
  const isOpen = (date: string) => !input.dayOffs.includes(date);

  const live = input.bookings.filter((b) => b.status !== "CANCELLED");
  const completed = input.bookings.filter((b) => b.status === "COMPLETED");
  const noShow = input.bookings.filter((b) => b.status === "NO_SHOW");
  const cancelled = input.bookings.filter((b) => b.status === "CANCELLED");
  const sum = (rows: ReportBooking[]) => rows.reduce((s, b) => s + b.price, 0);

  const capacityOf = (date: string) => {
    if (!isOpen(date)) return 0;
    const h = hoursOf(date);
    return input.staff.length ? input.staff.reduce((s, st) => s + staffMinutes(st, date, h), 0) : openMinutes(h) * input.units;
  };
  const bookedOf = (rows: ReportBooking[]) => rows.filter((b) => OCCUPYING.has(b.status)).reduce((s, b) => s + minutes(b), 0);

  const availableMinutes = days.reduce((s, d) => s + capacityOf(d), 0);
  const bookedMinutes = bookedOf(input.bookings);
  const ratio = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 1000) / 10 : null);

  const byDay = days.map((date) => {
    const rows = input.bookings.filter((b) => b.date === date);
    return {
      date,
      bookings: rows.filter((b) => b.status !== "CANCELLED").length,
      revenue: sum(rows.filter((b) => b.status === "COMPLETED")),
      utilization: ratio(bookedOf(rows), capacityOf(date)),
    };
  });

  const serviceIds = [...new Set(live.map((b) => b.serviceId))];
  const byService = serviceIds
    .map((id) => {
      const rows = live.filter((b) => b.serviceId === id);
      return { serviceId: id, name: rows[0].serviceName, bookings: rows.length, revenue: sum(rows.filter((b) => b.status === "COMPLETED")) };
    })
    .sort((a, b) => b.revenue - a.revenue || b.bookings - a.bookings);

  const byStaff = input.staff.map((s) => {
    const rows = input.bookings.filter((b) => b.staffId === s.id);
    const avail = days.filter(isOpen).reduce((t, d) => t + staffMinutes(s, d, hoursOf(d)), 0);
    return {
      staffId: s.id,
      name: s.name,
      bookings: rows.filter((b) => b.status !== "CANCELLED").length,
      revenue: sum(rows.filter((b) => b.status === "COMPLETED")),
      bookedMinutes: bookedOf(rows),
      availableMinutes: avail,
      utilization: ratio(bookedOf(rows), avail),
    };
  });

  return {
    from: input.from,
    to: input.to,
    totals: {
      bookings: live.length,
      completed: completed.length,
      cancelled: cancelled.length,
      noShow: noShow.length,
      revenue: sum(completed),
      noShowRate: ratio(noShow.length, completed.length + noShow.length),
      cancelRate: ratio(cancelled.length, input.bookings.length),
      utilization: ratio(bookedMinutes, availableMinutes),
      bookedMinutes,
      availableMinutes,
      reviewCount: input.reviews.length,
      avgRating: input.reviews.length ? Math.round((input.reviews.reduce((s, r) => s + r.rating, 0) / input.reviews.length) * 10) / 10 : null,
    },
    byDay,
    byService,
    byStaff,
  };
}
