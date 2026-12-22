import { beforeEach, describe, expect, it, vi } from "vitest";

const findMany = vi.fn();
vi.mock("./prisma", () => ({ prisma: { serviceAddon: { findMany: (...a: unknown[]) => findMany(...a) } } }));

const { resolveAddons, parseAddonParam, AddonError, MAX_ADDONS } = await import("./addons");

const addon = (id: string, over: Partial<{ active: boolean; isAddon: boolean; price: number; durationMin: number }> = {}) => ({
  serviceId: "main", addonId: id,
  addon: { id, nameVi: `vi ${id}`, nameEn: `en ${id}`, price: 50000, durationMin: 15, active: true, isAddon: true, ...over },
});

describe("resolveAddons", () => {
  beforeEach(() => findMany.mockReset());

  it("returns nothing without a database call when none are chosen", async () => {
    expect(await resolveAddons("main", [])).toEqual({ addons: [], min: 0, price: 0 });
    expect(await resolveAddons("main", undefined)).toEqual({ addons: [], min: 0, price: 0 });
    expect(findMany).not.toHaveBeenCalled();
  });

  it("sums minutes and price, keeps the chosen order and ignores duplicates", async () => {
    findMany.mockResolvedValue([addon("b", { price: 60000, durationMin: 20 }), addon("a")]);
    const r = await resolveAddons("main", ["a", "b", "a"]);
    expect(r.addons.map((x) => x.id)).toEqual(["a", "b"]);
    expect(r.min).toBe(35);
    expect(r.price).toBe(110000);
    expect(findMany.mock.calls[0][0].where).toEqual({ serviceId: "main", addonId: { in: ["a", "b"] } });
  });

  it("rejects an add-on the main service does not allow", async () => {
    findMany.mockResolvedValue([addon("a")]);
    await expect(resolveAddons("main", ["a", "x"])).rejects.toBeInstanceOf(AddonError);
  });

  it("rejects inactive add-ons and services that are no longer add-ons", async () => {
    findMany.mockResolvedValue([addon("a", { active: false })]);
    await expect(resolveAddons("main", ["a"])).rejects.toBeInstanceOf(AddonError);
    findMany.mockResolvedValue([addon("a", { isAddon: false })]);
    await expect(resolveAddons("main", ["a"])).rejects.toBeInstanceOf(AddonError);
  });

  it("caps how many add-ons one booking can carry", async () => {
    const ids = Array.from({ length: MAX_ADDONS + 1 }, (_, i) => `a${i}`);
    await expect(resolveAddons("main", ids)).rejects.toBeInstanceOf(AddonError);
    expect(findMany).not.toHaveBeenCalled();
  });
});

describe("parseAddonParam", () => {
  it("splits a comma list and drops blanks", () => {
    expect(parseAddonParam("a, b,,c ")).toEqual(["a", "b", "c"]);
    expect(parseAddonParam(null)).toEqual([]);
  });
});
