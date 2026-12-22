import { prisma } from "./prisma";

/**
 * Replace a service's add-on rules. A main service gets `addonIds` (add-ons it allows);
 * an add-on gets `mainIds` (main services it applies to). Ids of the wrong kind are dropped.
 */
export async function setAddonRules(serviceId: string, isAddon: boolean, ids: string[]) {
  const others = await prisma.service.findMany({ where: { id: { in: ids }, isAddon: !isAddon }, select: { id: true } });
  const keep = others.map((o) => o.id).filter((id) => id !== serviceId);
  await prisma.serviceAddon.deleteMany({ where: isAddon ? { addonId: serviceId } : { serviceId } });
  if (keep.length) {
    await prisma.serviceAddon.createMany({ data: keep.map((id) => (isAddon ? { serviceId: id, addonId: serviceId } : { serviceId, addonId: id })) });
  }
}

/** Admin list item: the service plus both sides of its add-on rules. */
export const withRules = <T extends { addons: { addonId: string }[]; addonFor: { serviceId: string }[] }>({ addons, addonFor, ...s }: T) => ({
  ...s,
  addonIds: addons.map((a) => a.addonId),
  mainIds: addonFor.map((a) => a.serviceId),
});

export const rulesInclude = { addons: { select: { addonId: true } }, addonFor: { select: { serviceId: true } } } as const;
