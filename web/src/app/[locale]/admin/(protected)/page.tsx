import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { nowInSpa, toHHMM } from "@/lib/time";
import { znsMode } from "@/lib/zns/client";
import BookingTable from "@/components/admin/BookingTable";
import { Link } from "@/i18n/navigation";

export default async function Dashboard({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");
  const { date: today, minutes } = nowInSpa();
  const [todays, pending, failed] = await Promise.all([
    prisma.booking.findMany({ where: { date: today, status: { not: "CANCELLED" } }, include: { service: true }, orderBy: { startTime: "asc" } }),
    prisma.booking.count({ where: { status: "PENDING", date: { gte: today } } }),
    prisma.notification.count({ where: { status: "FAILED", createdAt: { gte: new Date(`${today}T00:00:00+07:00`) } } }),
  ]);
  const upcoming = todays.filter((b) => { const [h, m] = b.startTime.split(":").map(Number); const s = h * 60 + m; return s >= minutes && s <= minutes + 120 && b.status !== "COMPLETED"; });
  const tiles = [
    { label: t("todayBookings"), value: todays.length, tone: "" },
    { label: t("pendingCount"), value: pending, tone: pending ? "text-warn" : "" },
    { label: t("upcoming"), value: upcoming.length, tone: "" },
    { label: t("znsFailed"), value: failed, tone: failed ? "text-bad" : "" },
  ];
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-display text-2xl font-bold">{t("dashboard")}</h1><div className="text-sm text-muted">{today} · {toHHMM(minutes)} · {t("znsMode")}: <b>{znsMode()}</b></div></div>
        <Link href="/admin/bookings" className="btn-outline">{t("bookings")} →</Link>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map((k) => <div key={k.label} className="card p-4"><div className="text-xs text-muted">{k.label}</div><div className={`tabular mt-1 text-3xl font-bold ${k.tone}`}>{k.value}</div></div>)}
      </div>
      <h2 className="mt-8 text-lg font-semibold">{t("todayBookings")}</h2>
      <div className="mt-3"><BookingTable bookings={todays} locale={locale} /></div>
    </div>
  );
}
