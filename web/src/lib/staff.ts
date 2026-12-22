import { nowInSpa } from "./time";

/** Admin view of a therapist: services, weekly shifts, upcoming time off. */
export const staffInclude = () => ({
  services: { select: { serviceId: true } },
  shifts: { orderBy: [{ weekday: "asc" as const }, { start: "asc" as const }] },
  timeOff: { where: { date: { gte: nowInSpa().date } }, orderBy: { date: "asc" as const } },
});

export function serializeStaff<T extends { services: { serviceId: string }[] }>(s: T) {
  const { services, ...rest } = s;
  return { ...rest, serviceIds: services.map((x) => x.serviceId) };
}
