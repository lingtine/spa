import { describe, expect, it } from "vitest";
import { buildIcs, isValidPhone, maskPhone, normalizeCode, normalizePhone } from "./client-format";

describe("normalizePhone", () => {
  it("strips separators and converts +84/84 to 0", () => {
    expect(normalizePhone("0912 345 678")).toBe("0912345678");
    expect(normalizePhone("0912.345.678")).toBe("0912345678");
    expect(normalizePhone("+84 912 345 678")).toBe("0912345678");
    expect(normalizePhone("84912345678")).toBe("0912345678");
  });
  it("validates 10 digits starting with 0", () => {
    expect(isValidPhone("+84912345678")).toBe(true);
    expect(isValidPhone("091234567")).toBe(false);
    expect(isValidPhone("1912345678")).toBe(false);
  });
});

describe("maskPhone", () => {
  it("keeps the first 4 and last 3 digits", () => expect(maskPhone("0912345678")).toBe("0912 *** 678"));
});

describe("normalizeCode", () => {
  it("adds the SPA- prefix and upper-cases", () => {
    expect(normalizeCode(" abc123 ")).toBe("SPA-ABC123");
    expect(normalizeCode("spa-abc123")).toBe("SPA-ABC123");
    expect(normalizeCode("SPAABC123")).toBe("SPA-ABC123");
    expect(normalizeCode("SPA-AB12")).toBe("SPA-AB12");
    expect(normalizeCode("SPAAB12")).toBe("SPA-AB12");
    // A bare 6-char code that happens to start with "SPA" is kept whole.
    expect(normalizeCode("spa2k9")).toBe("SPA-SPA2K9");
    expect(normalizeCode("SPAX")).toBe("SPA-SPAX");
    expect(normalizeCode("")).toBe("");
  });
});

describe("buildIcs", () => {
  it("converts spa time to UTC", () => {
    const ics = buildIcs({ uid: "x", title: "Massage, 60'", date: "2026-12-24", startTime: "09:00", endTime: "10:00" });
    expect(ics).toContain("DTSTART:20261224T020000Z");
    expect(ics).toContain("DTEND:20261224T030000Z");
    expect(ics).toContain("SUMMARY:Massage\\, 60'");
  });
});
