import { describe, expect, it } from "vitest";
import { depositFor, depositValueFor } from "./policy";

const s = (over = {}) => ({ depositMode: "ALL", depositType: "PERCENT", depositValue: 30, ...over });

describe("deposit policy", () => {
  it("percent rounds to 1,000đ and respects the floor and the price", () => {
    expect(depositValueFor(s(), 450_000)).toBe(135_000);
    expect(depositValueFor(s(), 355_000)).toBe(107_000);
    expect(depositValueFor(s(), 20_000)).toBe(10_000); // floor
    expect(depositValueFor(s({ depositType: "FIXED", depositValue: 500_000 }), 300_000)).toBe(300_000); // capped at price
    expect(depositValueFor(s({ depositValue: 0 }), 300_000)).toBe(0);
  });
  it("modes", () => {
    expect(depositFor(s({ depositMode: "NONE" }), 300_000, null)).toBe(0);
    expect(depositFor(s({ depositMode: "NONE" }), 300_000, null, true)).toBe(0);
    expect(depositFor(s(), 300_000, null)).toBe(90_000);
    expect(depositFor(s({ depositMode: "NO_SHOW" }), 300_000, null)).toBe(0);
    expect(depositFor(s({ depositMode: "NO_SHOW" }), 300_000, { noShowCount: 0 })).toBe(0);
    expect(depositFor(s({ depositMode: "NO_SHOW" }), 300_000, { noShowCount: 1 })).toBe(90_000);
    expect(depositFor(s({ depositMode: "NO_SHOW" }), 300_000, { noShowCount: 0 }, true)).toBe(90_000);
  });
});
