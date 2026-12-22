// Add-on services: extras booked on top of a main service, by the same therapist, in one slot.
import { prisma } from "./prisma";

export const MAX_ADDONS = 5;

export class AddonError extends Error {
  constructor() { super("ADDON_INVALID"); }
}

export type ResolvedAddons = {
  addons: { id: string; nameVi: string; nameEn: string; price: number; durationMin: number }[];
  /** Extra minutes added to the main service's slot. */
  min: number;
  price: number;
};

export const NO_ADDONS: ResolvedAddons = { addons: [], min: 0, price: 0 };

/**
 * Validate the add-ons chosen for a main service: each must be an active add-on that the
 * main service allows (ServiceAddon rule). Duplicates are ignored. Throws AddonError.
 */
export async function resolveAddons(serviceId: string, ids: string[] | undefined): Promise<ResolvedAddons> {
  const unique = [...new Set((ids ?? []).filter(Boolean))];
  if (unique.length === 0) return NO_ADDONS;
  if (unique.length > MAX_ADDONS) throw new AddonError();
  const rules = await prisma.serviceAddon.findMany({ where: { serviceId, addonId: { in: unique } }, include: { addon: true } });
  const addons = rules.map((r) => r.addon).filter((a) => a.active && a.isAddon);
  if (addons.length !== unique.length) throw new AddonError();
  addons.sort((a, b) => unique.indexOf(a.id) - unique.indexOf(b.id));
  return {
    addons: addons.map((a) => ({ id: a.id, nameVi: a.nameVi, nameEn: a.nameEn, price: a.price, durationMin: a.durationMin })),
    min: addons.reduce((s, a) => s + a.durationMin, 0),
    price: addons.reduce((s, a) => s + a.price, 0),
  };
}

/** "a,b,c" query param → ids. */
export const parseAddonParam = (v: string | null) => (v ? v.split(",").map((s) => s.trim()).filter(Boolean) : []);
