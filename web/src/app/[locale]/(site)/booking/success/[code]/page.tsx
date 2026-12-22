import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/navigation";
import { formatDateLong, formatVND } from "@/lib/time";

export default async function Success({ params }: { params: Promise<{ locale: string; code: string }> }) {
  const { locale, code } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("booking");
  const st = await getTranslations("status");
  const b = await prisma.booking.findUnique({ where: { code: code.toUpperCase() }, include: { service: true, staff: true } });
  if (!b) notFound();
  const name = locale === "en" ? b.service.nameEn : b.service.nameVi;
  return (
    <div className="mx-auto max-w-lg px-4 py-12 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-jade-soft text-2xl text-jade">✓</div>
      <h1 className="font-display mt-4 text-3xl font-bold">{t("successTitle")}</h1>
      <p className="mt-2 text-muted">{t("successLede", { phone: b.phone })}</p>
      <div className="card mt-6 p-6">
        <div className="text-xs uppercase tracking-wider text-muted">{t("yourCode")}</div>
        <div className="font-display tabular mt-1 text-4xl font-bold text-jade">{b.code}</div>
        <div className="mt-1 text-xs text-muted">{t("keepCode")}</div>
        <dl className="mt-5 grid gap-2 border-t border-line pt-4 text-left text-sm">
          <div className="flex justify-between"><dt className="text-muted">{t("step1")}</dt><dd className="font-medium">{name}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">{t("step2")}</dt><dd className="font-medium">{formatDateLong(b.date, locale)} · {b.startTime}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">{t("estimate")}</dt><dd className="tabular font-bold text-jade">{formatVND(b.service.price)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Status</dt><dd><span className={`chip-${b.status.toLowerCase()}`}>{st(b.status as "PENDING")}</span></dd></div>
        </dl>
      </div>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <a href={process.env.NEXT_PUBLIC_ZALO_OA_URL || "#"} className="btn-primary">{t("followOA")}</a>
        <Link href="/booking" className="btn-outline">{t("bookAnother")}</Link>
      </div>
    </div>
  );
}
