import { describe, expect, it } from "vitest";
import { buildReport, daysBetween, type ReportBooking, type ReportInput } from "./reports";

// 2027-01-04 is a Monday
const hours = Array.from({ length: 7 }, (_, weekday) => ({ weekday, closed: weekday === 0, openTime: "09:00", closeTime: "17:00", breakStart: "12:00", breakEnd: "13:00" }));
const b = (over: Partial<ReportBooking>): ReportBooking => ({ date: "2027-01-04", startTime: "09:00", endTime: "10:00", status: "COMPLETED", price: 100, serviceId: "s1", serviceName: "Massage", staffId: null, ...over });
const base = (over: Partial<ReportInput> = {}): ReportInput => ({ from: "2027-01-04", to: "2027-01-04", bookings: [], staff: [], hours, dayOffs: [], units: 2, reviews: [], ...over });

describe("buildReport", () => {
  it("days inclusive", () => {
    expect(daysBetween("2027-01-30", "2027-02-02")).toEqual(["2027-01-30", "2027-01-31", "2027-02-01", "2027-02-02"]);
  });

  it("totals, rates and revenue from completed only", () => {
    const r = buildReport(base({
      bookings: [b({}), b({ status: "NO_SHOW" }), b({ status: "CANCELLED" }), b({ status: "CONFIRMED", price: 500 })],
      reviews: [{ rating: 5 }, { rating: 4 }],
    }));
    expect(r.totals).toMatchObject({ bookings: 3, completed: 1, noShow: 1, cancelled: 1, revenue: 100, noShowRate: 50, cancelRate: 25, avgRating: 4.5, reviewCount: 2 });
  });

  it("utilization without staff = booked / (open minutes minus break × units)", () => {
    // open 8h - 1h break = 420 min × 2 units = 840; booked 60 + 60 (no-show counts) = 120
    const r = buildReport(base({ bookings: [b({}), b({ status: "NO_SHOW" }), b({ status: "CANCELLED" })] }));
    expect(r.totals.availableMinutes).toBe(840);
    expect(r.totals.bookedMinutes).toBe(120);
    expect(r.totals.utilization).toBe(14.3);
  });

  it("closed day and day off add no capacity", () => {
    const r = buildReport(base({ from: "2027-01-03", to: "2027-01-05", dayOffs: ["2027-01-05"] }));
    expect(r.totals.availableMinutes).toBe(840); // only Monday
    expect(r.byDay.map((d) => d.utilization)).toEqual([null, 0, null]);
  });

  it("with staff: shifts clipped to hours, minus time off", () => {
    const staff = [
      { id: "a", name: "Anna", shifts: [{ weekday: 1, start: "08:00", end: "13:00" }], timeOff: [{ date: "2027-01-04", start: "09:00", end: "10:00" }] },
      { id: "b", name: "Bình", shifts: [{ weekday: 1, start: "13:00", end: "17:00" }], timeOff: [] },
      { id: "c", name: "Chi", shifts: [{ weekday: 1, start: "09:00", end: "17:00" }], timeOff: [{ date: "2027-01-04", start: null, end: null }] },
    ];
    const r = buildReport(base({ staff, bookings: [b({ staffId: "b", startTime: "13:00", endTime: "15:00" })] }));
    // Anna 09:00–13:00 = 240 − 60 lunch − 60 off = 120; Bình 240; Chi off all day
    expect(r.byStaff.map((s) => [s.name, s.availableMinutes, s.utilization])).toEqual([["Anna", 120, 0], ["Bình", 240, 50], ["Chi", 0, null]]);
    expect(r.totals.availableMinutes).toBe(360);
  });

  it("services ranked by revenue", () => {
    const r = buildReport(base({ bookings: [b({ serviceId: "s1", price: 100 }), b({ serviceId: "s2", serviceName: "Facial", price: 300 }), b({ serviceId: "s1", price: 100 })] }));
    expect(r.byService).toEqual([{ serviceId: "s2", name: "Facial", bookings: 1, revenue: 300 }, { serviceId: "s1", name: "Massage", bookings: 2, revenue: 200 }]);
  });
});
