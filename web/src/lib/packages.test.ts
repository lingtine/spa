import { describe, expect, it, vi } from "vitest";

vi.mock("./prisma", () => ({ prisma: {} }));

import { dueForReminder, expiryFor, packageUsage, refusalFor } from "./packages";

const course = { totalSessions: 10, expiresOn: "2027-03-31", cancelledAt: null };

describe("packageUsage", () => {
  it("counts booked sessions as remaining but not available", () => {
    expect(packageUsage(course, 3, 2, "2027-01-10")).toEqual({ used: 3, booked: 2, remaining: 7, available: 5, state: "ACTIVE" });
  });
  it("is usable through the expiry day, expired the day after", () => {
    expect(packageUsage(course, 0, 0, "2027-03-31").state).toBe("ACTIVE");
    expect(packageUsage(course, 0, 0, "2027-04-01")).toMatchObject({ state: "EXPIRED", available: 0, remaining: 10 });
  });
  it("used up wins over expired; cancelled wins over everything", () => {
    expect(packageUsage(course, 10, 0, "2027-04-01").state).toBe("USED_UP");
    expect(packageUsage({ ...course, cancelledAt: new Date() }, 10, 0, "2027-01-01")).toMatchObject({ state: "CANCELLED", available: 0 });
  });
  it("never goes negative when more sessions were deducted than sold", () => {
    expect(packageUsage(course, 12, 0, "2027-01-01")).toMatchObject({ remaining: 0, available: 0, state: "USED_UP" });
  });
});

describe("expiryFor", () => {
  it("adds the valid days, or never expires at 0", () => {
    expect(expiryFor("2026-12-23", 90)).toBe("2027-03-23");
    expect(expiryFor("2026-12-23", 0)).toBeNull();
  });
});

describe("refusalFor", () => {
  const p = { ...course, serviceId: "svc", customerPhone: "0909123456" };
  const visit = { serviceId: "svc", phone: "0909123456", date: "2027-01-10" };
  it("accepts the owner's visit for the course's service", () => {
    expect(refusalFor(p, 3, 2, visit)).toBeNull();
  });
  it("refuses another phone number", () => {
    expect(refusalFor(p, 0, 0, { ...visit, phone: "0911111111" })).toBe("WRONG_CUSTOMER");
  });
  it("refuses another service, a cancelled course, a visit after expiry", () => {
    expect(refusalFor(p, 0, 0, { ...visit, serviceId: "other" })).toBe("WRONG_SERVICE");
    expect(refusalFor({ ...p, cancelledAt: new Date() }, 0, 0, visit)).toBe("CANCELLED");
    expect(refusalFor(p, 0, 0, { ...visit, date: "2027-04-01" })).toBe("EXPIRED");
  });
  it("refuses when used + booked reach the total", () => {
    expect(refusalFor(p, 8, 2, visit)).toBe("NO_SESSIONS");
    expect(refusalFor(p, 8, 1, visit)).toBeNull();
  });
});

describe("dueForReminder", () => {
  const day = 86_400_000;
  const now = new Date("2027-02-01T03:00:00Z");
  const ago = (d: number) => new Date(now.getTime() - d * day);
  const active = packageUsage(course, 3, 0, "2027-02-01");

  it("waits for the quiet period after the last session", () => {
    expect(dueForReminder({ createdAt: ago(60), remindedAt: null, lastSessionAt: ago(20) }, active, 21, now)).toBe(false);
    expect(dueForReminder({ createdAt: ago(60), remindedAt: null, lastSessionAt: ago(21) }, active, 21, now)).toBe(true);
  });
  it("counts from the purchase when no session was taken yet", () => {
    expect(dueForReminder({ createdAt: ago(30), remindedAt: null, lastSessionAt: null }, active, 21, now)).toBe(true);
  });
  it("reminds once per quiet period, again after the next visit", () => {
    expect(dueForReminder({ createdAt: ago(90), remindedAt: ago(5), lastSessionAt: ago(30) }, active, 21, now)).toBe(false);
    expect(dueForReminder({ createdAt: ago(90), remindedAt: ago(40), lastSessionAt: ago(30) }, active, 21, now)).toBe(true);
  });
  it("skips when off, when a visit is booked, or nothing is left", () => {
    const due = { createdAt: ago(60), remindedAt: null, lastSessionAt: ago(30) };
    expect(dueForReminder(due, active, 0, now)).toBe(false);
    expect(dueForReminder(due, packageUsage(course, 3, 1, "2027-02-01"), 21, now)).toBe(false);
    expect(dueForReminder(due, packageUsage(course, 10, 0, "2027-02-01"), 21, now)).toBe(false);
    expect(dueForReminder(due, packageUsage(course, 3, 0, "2027-04-02"), 21, now)).toBe(false);
  });
});
