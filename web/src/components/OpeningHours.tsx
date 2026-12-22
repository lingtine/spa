import { getTranslations } from "next-intl/server";
import { daysLabel, type HoursGroup } from "@/lib/hours-summary";

/** Weekly hours as short lines ("T2 – T7  09:00 – 21:00", "CN  Nghỉ"), from BusinessHours. */
export default async function OpeningHours({ groups, locale, className = "" }: { groups: HoursGroup[]; locale: string; className?: string }) {
  const c = await getTranslations("common");
  return (
    <dl className={`grid gap-1 ${className}`}>
      {groups.map((g) => (
        <div key={g.days.join("-")} className="flex justify-between gap-4">
          <dt className="text-muted">{daysLabel(g.days, locale)}</dt>
          <dd className={`tabular font-medium ${g.closed ? "text-bad" : ""}`}>{g.closed ? c("closed") : `${g.open} – ${g.close}`}</dd>
        </div>
      ))}
    </dl>
  );
}
