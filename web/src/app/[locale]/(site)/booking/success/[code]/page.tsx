import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/navigation";
import { formatDateLong, formatVND } from "@/lib/time";
import PayDepositButton from "@/components/PayDepositButton";

export const dynamic = "force-dynamic";

export default async function Success({ params, searchParams }: { params: Promise<{ locale: string; code: string }>; searchParams: Promise<{ payment?: string }> }) {
  const { locale, code } = await params;
  const { payment } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("booking");
  const st = await getTranslations("status");
  const b = await prisma.booking.findUnique({ where: { code: code.toUpperCase() }, include: { service: true, staff: true } });
  if (!b) notFound();
  const name = locale === "en" ? b.service.nameEn : b.service.nameVi;
  const awaitingDeposit = b.status === "PENDING" && b.paymentStatus === "PENDING";
  const holdOpen = awaitingDeposit && (!b.expiresAt || b.expiresAt > new Date());
  return (
    <div className="mx-auto max-w-lg px-4 py-12 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-jade-soft text-2xl text-jade">{awaitingDeposit ? "₫" : "✓"}</div>
      <h1 className="font-display mt-4 text-3xl font-bold">{awaitingDeposit ? t("depositTitle") : t("successTitle")}</h1>
      <p className="mt-2 text-muted">
        {awaitingDeposit
          ? holdOpen ? t("depositLede", { amount: formatVND(b.depositAmount), time: b.expiresAt ? b.expiresAt.toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit" }) : "" }) : t("depositExpired")
          : b.paymentStatus === "PAID" ? t("depositPaidLede", { amount: formatVND(b.depositAmount) }) : t("successLede", { phone: b.phone })}
      </p>
      {payment === "failed" && awaitingDeposit && <p className="mt-3 rounded-xl bg-bad/10 px-4 py-2 text-sm text-bad">{t("paymentFailed")}</p>}
      {holdOpen && <div className="mt-4 flex justify-center"><PayDepositButton code={b.code} /></div>}
      <div className="card mt-6 p-6">
        <div className="text-xs uppercase tracking-wider text-muted">{t("yourCode")}</div>
        <div className="font-display tabular mt-1 text-4xl font-bold text-jade">{b.code}</div>
        <div className="mt-1 text-xs text-muted">{t("keepCode")}</div>
        <dl className="mt-5 grid gap-2 border-t border-line pt-4 text-left text-sm">
          <div className="flex justify-between"><dt className="text-muted">{t("step1")}</dt><dd className="font-medium">{name}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">{t("step2")}</dt><dd className="font-medium">{formatDateLong(b.date, locale)} · {b.startTime}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">{t("estimate")}</dt><dd className="tabular font-bold text-jade">{formatVND(b.service.price)}</dd></div>
          {b.depositAmount > 0 && <div className="flex justify-between"><dt className="text-muted">{t("deposit")}</dt><dd className="tabular font-medium">{formatVND(b.depositAmount)} · {t(`payment.${b.paymentStatus}` as "payment.NONE")}</dd></div>}
          {b.staff && <div className="flex justify-between"><dt className="text-muted">{t("staff")}</dt><dd className="font-medium">{b.staff.name}</dd></div>}
          <div className="flex justify-between"><dt className="text-muted">{t("statusLabel")}</dt><dd><span className={`chip-${b.status.toLowerCase()}`}>{st(b.status as "PENDING")}</span></dd></div>
        </dl>
      </div>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <a href={process.env.NEXT_PUBLIC_ZALO_OA_URL || "#"} className="btn-primary">{t("followOA")}</a>
        <Link href="/booking" className="btn-outline">{t("bookAnother")}</Link>
      </div>
    </div>
  );
}
