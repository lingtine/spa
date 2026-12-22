"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

export type StaffOption = { id: string; name: string; avatarUrl: string | null; bio: string | null };

/** "Anyone" + therapists who do this service. Renders nothing when the spa does not track staff. */
export default function StaffPicker({ serviceId, value, onChange, onLoaded }: {
  serviceId: string; value: string | null; onChange: (id: string | null) => void; onLoaded?: (staff: StaffOption[]) => void;
}) {
  const t = useTranslations("booking");
  const [staff, setStaff] = useState<StaffOption[]>([]);
  useEffect(() => {
    let alive = true;
    fetch(`/api/staff?serviceId=${encodeURIComponent(serviceId)}`)
      .then(async (r) => (r.ok ? ((await r.json().catch(() => ({}))) as { staff?: StaffOption[] }) : {} as { staff?: StaffOption[] }))
      .then((d) => { if (alive) { setStaff(d.staff || []); onLoaded?.(d.staff || []); } })
      .catch(() => { if (alive) { setStaff([]); onLoaded?.([]); } });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceId]);
  if (staff.length === 0) return null;
  const chip = (active: boolean) => `min-h-10 rounded-full border px-4 py-2 text-sm font-medium transition ${active ? "border-jade bg-jade text-white" : "border-line bg-white hover:border-jade"}`;
  return (
    <div className="mb-6">
      <h2 className="text-lg font-semibold">{t("pickStaff")}</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={chip(value === null)} aria-pressed={value === null} onClick={() => onChange(null)}>{t("anyStaff")}</button>
        {staff.map((s) => (
          <button key={s.id} type="button" className={chip(value === s.id)} aria-pressed={value === s.id} onClick={() => onChange(s.id)} title={s.bio ?? undefined}>{s.name}</button>
        ))}
      </div>
    </div>
  );
}
