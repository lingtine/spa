import { describe, expect, it } from "vitest";
import { addDaysISO, checkSlot, computeSlots, pickStaff, toHHMM, toMin, type EngineBooking, type EngineInput } from "./engine";

const DATE = "2027-01-04"; // Monday

function base(over: Partial<EngineInput> = {}): EngineInput {
  return {
    date: DATE,
    today: "2027-01-01",
    nowMin: 600,
    service: { id: "svc", durationMin: 60 },
    hours: { closed: false, openTime: "09:00", closeTime: "21:00" },
    dayOff: null,
    bookings: [],
    staff: [],
    resource: null,
    settings: { slotMinutes: 30, bookingLeadMin: 60, bufferMin: 0, maxAdvanceDays: 60, capacity: 3 },
    ...over,
  };
}

const b = (id: string, start: string, end: string, extra: Partial<EngineBooking> = {}): EngineBooking => ({ id, startTime: start, endTime: end, ...extra });

/** The pre-engine algorithm (lib/availability.ts before this change), kept to prove parity. */
function legacySlots(input: EngineInput) {
  const open = toMin(input.hours!.openTime);
  const close = toMin(input.hours!.closeTime);
  const earliest = input.date === input.today ? input.nowMin + input.settings.bookingLeadMin : input.date < input.today ? Infinity : -Infinity;
  const out = [];
  for (let s = open; s + input.service.durationMin <= close; s += input.settings.slotMinutes) {
    const e = s + input.service.durationMin;
    const overlapping = input.bookings.filter((x) => toMin(x.startTime) < e && toMin(x.endTime) > s).length;
    const remaining = Math.max(0, input.settings.capacity - overlapping);
    out.push({ start: toHHMM(s), end: toHHMM(e), available: remaining > 0 && s >= earliest, remaining });
  }
  return out;
}

describe("regression: no staff, no resources", () => {
  const bookings = [b("1", "10:00", "11:30"), b("2", "10:30", "11:30"), b("3", "11:00", "12:00"), b("4", "14:00", "15:00")];
  const cases: [string, Partial<EngineInput>][] = [
    ["future day", { bookings }],
    ["today with lead time", { bookings, today: DATE, nowMin: 600 }],
    ["past day", { bookings, today: "2027-01-05" }],
    ["capacity 1, 90-min service, 15-min grid", { bookings, service: { id: "svc", durationMin: 90 }, settings: { slotMinutes: 15, bookingLeadMin: 0, bufferMin: 0, maxAdvanceDays: 60, capacity: 1 } }],
  ];
  it.each(cases)("%s matches the old algorithm", (_n, over) => {
    const input = base(over);
    const got = computeSlots(input).slots.map(({ start, end, available, remaining }) => ({ start, end, available, remaining }));
    expect(got).toEqual(legacySlots(input));
  });

  it("a resource sized like capacity behaves the same", () => {
    const tagged = bookings.map((x) => ({ ...x, resourceTypeId: "bed" }));
    const a = computeSlots(base({ bookings }));
    const r = computeSlots(base({ bookings: tagged, service: { id: "svc", durationMin: 60, resourceTypeId: "bed" }, resource: { id: "bed", quantity: 3 } }));
    expect(r.slots).toEqual(a.slots);
  });
});

describe("day rules", () => {
  it("closed weekday", () => {
    expect(computeSlots(base({ hours: { closed: true, openTime: "09:00", closeTime: "21:00" } }))).toMatchObject({ closed: true, reason: "CLOSED" });
  });
  it("day off", () => {
    expect(computeSlots(base({ dayOff: { reason: "Tết" } }))).toMatchObject({ closed: true, reason: "DAY_OFF" });
  });
  it("beyond the booking horizon, unless admin", () => {
    const far = base({ date: addDaysISO("2027-01-01", 61) });
    expect(computeSlots(far)).toMatchObject({ closed: true, reason: "TOO_FAR" });
    expect(computeSlots({ ...far, ignoreLead: true }).closed).toBe(false);
    expect(computeSlots(base({ date: addDaysISO("2027-01-01", 60) })).closed).toBe(false);
  });
  it("weekday hours bound the grid", () => {
    const r = computeSlots(base({ hours: { closed: false, openTime: "10:00", closeTime: "12:00" } }));
    expect(r.slots.map((s) => s.start)).toEqual(["10:00", "10:30", "11:00"]);
  });
  it("lunch break removes slots that touch it", () => {
    const r = computeSlots(base({ hours: { closed: false, openTime: "09:00", closeTime: "14:00", breakStart: "12:00", breakEnd: "13:00" } }));
    expect(r.slots.map((s) => s.start)).toEqual(["09:00", "09:30", "10:00", "10:30", "11:00", "13:00"]);
    expect(checkSlot(base({ hours: { closed: false, openTime: "09:00", closeTime: "14:00", breakStart: "12:00", breakEnd: "13:00" } }), "11:30").reason).toBe("BREAK");
  });
  it("lead time today, ignored for admin", () => {
    const today = base({ today: DATE, nowMin: 600 });
    expect(checkSlot(today, "10:30").reason).toBe("PAST");
    expect(checkSlot(today, "11:00").ok).toBe(true);
    expect(checkSlot({ ...today, ignoreLead: true }, "09:00").ok).toBe(true);
  });
  it("off-grid start inside hours is accepted, outside is not", () => {
    expect(checkSlot(base(), "09:10").ok).toBe(true);
    expect(checkSlot(base(), "20:30").reason).toBe("OUT_OF_HOURS");
  });
});

describe("buffer", () => {
  it("blocks cleanup time after a booking", () => {
    const input = base({ bookings: [b("1", "10:00", "11:00")], settings: { slotMinutes: 15, bookingLeadMin: 0, bufferMin: 15, maxAdvanceDays: 60, capacity: 1 } });
    expect(checkSlot(input, "11:00").ok).toBe(false);
    expect(checkSlot(input, "11:15").ok).toBe(true);
    // and before one: 09:00–10:00 + 15 min cleanup runs into 10:00
    expect(checkSlot(input, "09:00").ok).toBe(false);
    expect(checkSlot(input, "08:45").reason).toBe("OUT_OF_HOURS");
    expect(checkSlot({ ...input, settings: { ...input.settings, bufferMin: 0 } }, "11:00").ok).toBe(true);
  });
});

describe("excludeBookingId", () => {
  it("ignores the booking being moved", () => {
    const input = base({ bookings: [b("me", "10:00", "11:00")], settings: { slotMinutes: 30, bookingLeadMin: 0, bufferMin: 0, maxAdvanceDays: 60, capacity: 1 } });
    expect(checkSlot(input, "10:30").ok).toBe(false);
    expect(checkSlot({ ...input, excludeBookingId: "me" }, "10:30").ok).toBe(true);
  });
});

describe("resources", () => {
  const svc = { id: "svc", durationMin: 60, resourceTypeId: "couple" };
  it("counts only bookings on the same resource type", () => {
    const input = base({
      service: svc,
      resource: { id: "couple", quantity: 1 },
      bookings: [b("1", "10:00", "11:00", { resourceTypeId: "bed" }), b("2", "10:00", "11:00", { resourceTypeId: "bed" }), b("3", "10:00", "11:00", { resourceTypeId: "bed" })],
    });
    expect(checkSlot(input, "10:00").ok).toBe(true);
    expect(checkSlot({ ...input, bookings: [...input.bookings, b("4", "10:30", "11:30", { resourceTypeId: "couple" })] }, "10:00")).toMatchObject({ ok: false, reason: "FULL" });
  });
});

describe("staff", () => {
  const anna = { id: "anna", serviceIds: ["svc"], shifts: [{ start: "09:00", end: "15:00" }], timeOff: [] };
  const binh = { id: "binh", serviceIds: ["svc"], shifts: [{ start: "12:00", end: "21:00" }], timeOff: [] };
  const chi = { id: "chi", serviceIds: ["other"], shifts: [{ start: "09:00", end: "21:00" }], timeOff: [] };

  it("needs an eligible therapist on shift", () => {
    const input = base({ staff: [anna, binh, chi] });
    expect(checkSlot(input, "09:00").staffIds).toEqual(["anna"]);
    expect(checkSlot(input, "13:00").staffIds).toEqual(["anna", "binh"]);
    expect(checkSlot(input, "14:30").staffIds).toEqual(["binh"]); // anna's shift ends 15:00
    expect(checkSlot(base({ staff: [chi] }), "10:00")).toMatchObject({ ok: false, reason: "NO_STAFF" });
  });
  it("busy therapist (with buffer) is not offered", () => {
    const input = base({ staff: [anna, binh], bookings: [b("1", "12:00", "13:00", { staffId: "binh" })], settings: { slotMinutes: 30, bookingLeadMin: 0, bufferMin: 10, maxAdvanceDays: 60, capacity: 5 } });
    expect(checkSlot(input, "13:00").staffIds).toEqual(["anna"]);
    expect(checkSlot(input, "13:30").staffIds).toEqual(["anna", "binh"]);
  });
  it("time off, partial and whole day", () => {
    const partial = base({ staff: [{ ...anna, timeOff: [{ start: "09:00", end: "11:00" }] }] });
    expect(checkSlot(partial, "10:00").ok).toBe(false);
    expect(checkSlot(partial, "11:00").ok).toBe(true);
    const whole = base({ staff: [{ ...anna, timeOff: [{ start: null, end: null }] }] });
    expect(checkSlot(whole, "11:00").reason).toBe("NO_STAFF");
  });
  it("a chosen therapist restricts the slot", () => {
    const input = base({ staff: [anna, binh], staffId: "binh" });
    expect(checkSlot(input, "10:00").ok).toBe(false);
    expect(checkSlot(input, "13:00").staffIds).toEqual(["binh"]);
  });
  it("remaining is the smaller of free rooms and free staff", () => {
    const input = base({ staff: [anna, binh] });
    expect(checkSlot(input, "13:00").remaining).toBe(2);
    expect(checkSlot({ ...input, settings: { ...input.settings, capacity: 1 } }, "13:00").remaining).toBe(1);
  });
  it("anyone: least busy therapist, ties keep order", () => {
    expect(pickStaff(["anna", "binh"], [])).toBe("anna");
    expect(pickStaff(["anna", "binh"], [b("1", "09:00", "10:00", { staffId: "anna" })])).toBe("binh");
    expect(pickStaff([], [])).toBeNull();
  });
});
