/**
 * Pure slot engine: no DB, no clock. Callers load one day's data and pass it in,
 * so the same rules decide what the customer sees and what createBooking accepts.
 *
 * A candidate [s, e) is bookable when:
 *  - the day is open, not a day off, within the booking horizon and lead time,
 *  - it fits opening hours and does not touch the lunch break,
 *  - capacity is left: per resource type (room/bed) if the service has one,
 *    otherwise the spa-wide `capacity`,
 *  - and, once any staff exists, at least one eligible therapist is on shift,
 *    not on time off and not busy (buffer included).
 */

export type DayHours = { closed: boolean; openTime: string; closeTime: string; breakStart?: string | null; breakEnd?: string | null };

export type EngineBooking = { id: string; startTime: string; endTime: string; staffId?: string | null; resourceTypeId?: string | null };

export type EngineStaff = {
  id: string;
  serviceIds: string[];
  /** Shifts that apply on this date's weekday. */
  shifts: { start: string; end: string }[];
  /** Time off on this date; null start/end means the whole day. */
  timeOff: { start?: string | null; end?: string | null }[];
};

export type EngineSettings = { slotMinutes: number; bookingLeadMin: number; bufferMin: number; maxAdvanceDays: number; capacity: number };

export type EngineInput = {
  date: string;
  /** Spa-local today (YYYY-MM-DD) and minutes since midnight. */
  today: string;
  nowMin: number;
  service: { id: string; durationMin: number; resourceTypeId?: string | null };
  hours: DayHours | null;
  dayOff?: { reason?: string | null } | null;
  /** Active bookings on `date` (already excluding expired PENDING). */
  bookings: EngineBooking[];
  /** Every active staff member of the spa. Empty = staff is not tracked. */
  staff: EngineStaff[];
  resource?: { id: string; quantity: number } | null;
  settings: EngineSettings;
  /** Only this therapist. */
  staffId?: string | null;
  /** Ignore this booking (rescheduling it, or re-checking it after insert). */
  excludeBookingId?: string;
  /** Admin: skip lead time and booking horizon. */
  ignoreLead?: boolean;
};

export type SlotCheck = { ok: boolean; reason?: SlotReason; remaining: number; staffIds: string[] };
export type SlotReason = "CLOSED" | "DAY_OFF" | "TOO_FAR" | "PAST" | "OUT_OF_HOURS" | "BREAK" | "FULL" | "NO_STAFF";
export type Slot = { start: string; end: string; available: boolean; remaining: number; staffIds: string[] };

export function toMin(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function toHHMM(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

export function addDaysISO(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function weekdayOf(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

/** Day-level reason the date cannot be booked at all, if any. */
export function dayClosedReason(input: EngineInput): SlotReason | undefined {
  if (input.dayOff) return "DAY_OFF";
  if (!input.hours || input.hours.closed) return "CLOSED";
  if (!input.ignoreLead && input.date > addDaysISO(input.today, input.settings.maxAdvanceDays)) return "TOO_FAR";
  return undefined;
}

const overlaps = (aStart: number, aEnd: number, bStart: number, bEnd: number) => aStart < bEnd && bStart < aEnd;

/** Evaluate one start time (any minute, not only grid slots). */
export function checkSlot(input: EngineInput, startTime: string): SlotCheck {
  const fail = (reason: SlotReason, remaining = 0): SlotCheck => ({ ok: false, reason, remaining, staffIds: [] });
  const closed = dayClosedReason(input);
  if (closed) return fail(closed);
  const hours = input.hours!;
  const { settings, service } = input;
  const buffer = settings.bufferMin;

  const s = toMin(startTime);
  const e = s + service.durationMin;
  if (s < toMin(hours.openTime) || e > toMin(hours.closeTime)) return fail("OUT_OF_HOURS");
  if (hours.breakStart && hours.breakEnd && overlaps(s, e, toMin(hours.breakStart), toMin(hours.breakEnd))) return fail("BREAK");

  // A booking blocks [start, end + buffer); the candidate needs [s, e + buffer).
  const others = input.bookings.filter((b) => b.id !== input.excludeBookingId);
  const clashing = others.filter((b) => overlaps(s, e + buffer, toMin(b.startTime), toMin(b.endTime) + buffer));

  const useResource = !!(service.resourceTypeId && input.resource && input.resource.id === service.resourceTypeId);
  const limit = useResource ? input.resource!.quantity : settings.capacity;
  const used = useResource ? clashing.filter((b) => b.resourceTypeId === service.resourceTypeId).length : clashing.length;
  let remaining = Math.max(0, limit - used);

  let staffIds: string[] = [];
  if (input.staff.length > 0) {
    staffIds = input.staff
      .filter((st) => st.serviceIds.includes(service.id))
      .filter((st) => !input.staffId || st.id === input.staffId)
      .filter((st) => st.shifts.some((sh) => toMin(sh.start) <= s && e <= toMin(sh.end)))
      .filter((st) => !st.timeOff.some((t) => (!t.start || !t.end ? true : overlaps(s, e, toMin(t.start), toMin(t.end)))))
      .filter((st) => !clashing.some((b) => b.staffId === st.id))
      .map((st) => st.id);
    remaining = Math.min(remaining, staffIds.length);
  }

  const inPast = !input.ignoreLead && (input.date < input.today || (input.date === input.today && s < input.nowMin + settings.bookingLeadMin));
  if (inPast) return { ok: false, reason: "PAST", remaining, staffIds };
  if (remaining <= 0) return { ok: false, reason: input.staff.length > 0 && staffIds.length === 0 ? "NO_STAFF" : "FULL", remaining: 0, staffIds };
  return { ok: true, remaining, staffIds };
}

/** Grid of slots for the day. Slots that cross the lunch break are left out. */
export function computeSlots(input: EngineInput): { closed: boolean; reason?: SlotReason; slots: Slot[] } {
  const closed = dayClosedReason(input);
  if (closed) return { closed: true, reason: closed, slots: [] };
  const hours = input.hours!;
  const open = toMin(hours.openTime);
  const close = toMin(hours.closeTime);
  const slots: Slot[] = [];
  for (let s = open; s + input.service.durationMin <= close; s += input.settings.slotMinutes) {
    const start = toHHMM(s);
    const r = checkSlot(input, start);
    if (r.reason === "BREAK") continue;
    slots.push({ start, end: toHHMM(s + input.service.durationMin), available: r.ok, remaining: r.remaining, staffIds: r.staffIds });
  }
  return { closed: false, slots };
}

/** "Anyone": the free therapist with the fewest bookings that day (ties keep staff order). */
export function pickStaff(staffIds: string[], bookings: EngineBooking[]): string | null {
  if (staffIds.length === 0) return null;
  const load = (id: string) => bookings.filter((b) => b.staffId === id).length;
  return staffIds.reduce((best, id) => (load(id) < load(best) ? id : best), staffIds[0]);
}
