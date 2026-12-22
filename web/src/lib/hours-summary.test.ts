import { describe, expect, it } from "vitest";
import { daysLabel, groupHours, openEveryDay, openingHoursSpec } from "./hours-summary";
import { shortName } from "./public-data-format";

const day = (weekday: number, closed = false, openTime = "09:00", closeTime = "21:00") => ({ weekday, closed, openTime, closeTime, breakStart: null, breakEnd: null });
const fb = { openTime: "09:00", closeTime: "21:00" };

describe("groupHours", () => {
  it("merges a week with identical hours into one group", () => {
    const g = groupHours([0, 1, 2, 3, 4, 5, 6].map((d) => day(d)), fb);
    expect(g).toEqual([{ days: [1, 2, 3, 4, 5, 6, 0], closed: false, open: "09:00", close: "21:00" }]);
    expect(openEveryDay(g)).toBe(true);
    expect(daysLabel(g[0].days, "vi")).toBe("Tất cả các ngày");
  });

  it("splits weekdays, a different Saturday and a closed Sunday", () => {
    const rows = [day(0, true), day(1), day(2), day(3), day(4), day(5), day(6, false, "08:00", "22:00")];
    const g = groupHours(rows, fb);
    expect(g.map((x) => [daysLabel(x.days, "vi"), x.closed])).toEqual([["T2 – T6", false], ["T7", false], ["CN", true]]);
    expect(openEveryDay(g)).toBe(false);
    expect(openingHoursSpec(g)).toEqual([
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "09:00", closes: "21:00" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Saturday"], opens: "08:00", closes: "22:00" },
    ]);
  });

  it("fills missing rows from the fallback hours", () => {
    expect(groupHours([], fb)).toHaveLength(1);
  });
});

describe("shortName", () => {
  it("keeps the given name and the family initial", () => {
    expect(shortName("Nguyễn Thu Hà")).toBe("Hà N.");
    expect(shortName("  Lan ")).toBe("Lan");
  });
});
