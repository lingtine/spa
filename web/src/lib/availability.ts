import { computeSlots, type Slot } from "./scheduling/engine";
import { loadDay } from "./scheduling/load";

export { ACTIVE_STATUSES } from "./scheduling/load";
export type { Slot };

/** Public slots for one day and one service (optionally one therapist). */
/** `extraMin`: minutes of the chosen add-ons (see resolveAddons). */
export async function getAvailability(date: string, serviceId: string, opts: { staffId?: string | null; now?: Date; extraMin?: number } = {}) {
  const day = await loadDay(date, serviceId, opts);
  if (!day || day.service.isAddon) return { slots: [], closed: true, reason: "service" };
  const r = computeSlots(day.input);
  if (r.closed) return { slots: [], closed: true, reason: r.reason === "DAY_OFF" ? (day.dayOff?.reason ?? "dayoff") : r.reason?.toLowerCase() };
  return { slots: r.slots, closed: false };
}
