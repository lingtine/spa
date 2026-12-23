import { describe, expect, it } from "vitest";
import { formatDateLong } from "./time";

describe("formatDateLong", () => {
  it("names the weekday of the calendar date itself", () => {
    // 23 Dec 2026 is a Wednesday.
    expect(formatDateLong("2026-12-23", "vi")).toBe("Thứ Tư, 23/12/2026");
    expect(formatDateLong("2026-12-27", "en")).toBe("Sunday, 27/12/2026");
  });
});
