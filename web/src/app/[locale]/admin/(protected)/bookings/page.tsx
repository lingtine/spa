import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { nowInSpa } from "@/lib/time";
import BookingTable from "@/components/admin/BookingTable";
import ManualBookingForm from "@/components/admin/ManualBookingForm";
import { addDays, format } from "date-fns";

export default async function BookingsPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ date?: string; status?: string; source?: string; q?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations("admin");
  const st = await getTranslations("status");
  const { date: today } = nowInSpa();
  const date = sp.date === "all" ? undefined : sp.date || today;
  const where = {
    ...(date ? { date } : {}),
    ...(sp.status ? { status: sp.status } : {}),
    ...(sp.source ? { source: sp.source } : {}),
    ...(sp.q ? { OR: [{ phone: { contains: sp.q } }, { customerName: { contains: sp.q } }, { code: { contains: sp.q.toUpperCase() } }] } : {}),
  };
  const [bookings, services] = await Promise.all([
    prisma.booking.findMany({ where, include: { service: true }, orderBy: [{ date: "desc" }, { startTime: "asc" }], take: 200 }),
    prisma.service.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  const shift = (n: number) => format(addDays(new Date(`${date || today}T00:00:00`), n), "yyyy-MM-dd");
  const qs = (over: Record<string, string | undefined>) => { const p = new URLSearchParams(); for (const [k, v] of Object.entries({ ...sp, ...over })) if (v) p.set(k, v); return `?${p}`; };
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-2xl font-bold">{t("bookings")}</h1>
        <ManualBookingForm locale={locale} services={services.map((s) => ({ id: s.id, name: locale === "en" ? s.nameEn : s.nameVi, durationMin: s.durationMin }))} label={t("newBooking")} />
      </div>
      <form className="card mt-4 flex flex-wrap items-end gap-3 p-4 text-sm" method="get">
        <div>
          <label className="label" htmlFor="date">{t("date")}</label>
          <div className="flex gap-1">
            <a href={qs({ date: shift(-1) })} className="btn-ghost px-2">‹</a>
            <input id="date" type="date" name="date" defaultValue={date || ""} className="input w-auto" />
            <a href={qs({ date: shift(1) })} className="btn-ghost px-2">›</a>
            <a href={qs({ date: today })} className="btn-ghost">{locale === "en" ? "Today" : "Hôm nay"}</a>
            <a href={qs({ date: "all" })} className="btn-ghost">{t("filterAll")}</a>
          </div>
        </div>
        <div><label className="label" htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={sp.status || ""} className="input w-auto"><option value="">{t("filterAll")}</option>{["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"].map((s) => <option key={s} value={s}>{st(s as "PENDING")}</option>)}</select></div>
        <div><label className="label" htmlFor="source">Source</label>
          <select id="source" name="source" defaultValue={sp.source || ""} className="input w-auto"><option value="">{t("filterAll")}</option>{["WEB", "MINIAPP", "ADMIN"].map((s) => <option key={s} value={s}>{t(`source.${s}` as "source.WEB")}</option>)}</select></div>
        <div><label className="label" htmlFor="q">Tìm</label><input id="q" name="q" defaultValue={sp.q || ""} placeholder="SĐT / tên / mã" className="input w-44" /></div>
        <button className="btn-primary">OK</button>
      </form>
      <div className="mt-4"><BookingTable bookings={bookings} locale={locale} showDate={!date} /></div>
    </div>
  );
}
