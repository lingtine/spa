import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { Link } from "@/i18n/navigation";
import { formatDateLong, formatVND } from "@/lib/time";
import { formatSpaDate, formatSpaTime, maskPhone } from "@/lib/client-format";
import { AddToCalendar, CopyCodeButton, DepositHold, PaymentConfirming } from "@/components/BookingSuccessWidgets";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("successTitle"), robots: { index: false, follow: false } };
}

export default async function Success({ params, searchParams }: { params: Promise<{ locale: string; code: string }>; searchParams: Promise<{ payment?: string }> }) {
  const { locale, code } = await params;
  const { payment } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("booking");
  const c = await getTranslations("common");
  const st = await getTranslations("status");
  const [b, settings] = await Promise.all([
    prisma.booking.findUnique({ where: { code: decodeURIComponent(code).trim().toUpperCase() }, include: { service: true, staff: true, addons: true, customerPackage: { select: { id: true, nameVi: true, nameEn: true, totalSessions: true } } } }),
    getSettings(),
  ]);
  if (!b) notFound();

  const name = locale === "en" ? b.service.nameEn : b.service.nameVi;
  const now = new Date();
  const tel = `tel:${settings.hotline.replace(/[^\d+]/g, "")}`;
  const rebookHref = `/booking?service=${b.service.slug}`;
  const zalo = process.env.NEXT_PUBLIC_ZALO_OA_URL;
  const phone = maskPhone(b.phone);
  const ended = b.status === "CANCELLED" || b.status === "NO_SHOW";
  const awaitingDeposit = b.status === "PENDING" && b.paymentStatus === "PENDING";
  const confirmingPayment = awaitingDeposit && payment === "ok";
  const holdOpen = awaitingDeposit && !confirmingPayment && (!b.expiresAt || b.expiresAt > now);
  const holdExpired = awaitingDeposit && !confirmingPayment && !holdOpen;
  const at = (d: Date) => ({ time: formatSpaTime(d, locale), date: formatSpaDate(d, locale) });

  let icon = "✓";
  let iconCls = "bg-jade-soft text-jade";
  let title = t("successTitle");
  let lede: string | null = null;
  if (ended) {
    icon = b.status === "NO_SHOW" ? "!" : "✕";
    iconCls = "bg-bad/10 text-bad";
    title = b.status === "NO_SHOW" ? t("noShowTitle") : t("cancelledTitle");
    lede = b.status === "NO_SHOW" ? t("reasonNoShow")
      : b.cancelReason === "EXPIRED" ? (b.depositAmount > 0 ? t("reasonExpired") : t("reasonUnconfirmed"))
      : b.cancelReason === "PAID_AFTER_EXPIRY" ? t("reasonPaidLate")
      : b.cancelReason === "CUSTOMER" ? t("reasonCustomer")
      : t("reasonCancelled");
  } else if (confirmingPayment) {
    icon = "₫";
    title = t("paymentConfirming");
  } else if (awaitingDeposit) {
    icon = "₫";
    iconCls = "bg-warn/15 text-warn-ink";
    title = t("depositTitle");
    lede = holdOpen
      ? t("depositLede", { amount: formatVND(b.depositAmount), time: b.expiresAt ? formatSpaTime(b.expiresAt, locale) : "" })
      : t("depositExpired");
  } else if (b.paymentStatus === "PAID") {
    lede = t("depositPaidLede", { amount: formatVND(b.depositAmount) });
  } else if (b.status === "CONFIRMED") {
    lede = t("confirmedLede", { phone });
  } else {
    lede = t("successLede", { phone });
  }
  const pendingDeadline = !ended && !awaitingDeposit && b.status === "PENDING" && b.expiresAt && b.expiresAt > now ? at(b.expiresAt) : null;

  return (
    <div className="mx-auto max-w-lg px-4 py-12 text-center">
      <div aria-hidden="true" className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full text-2xl font-bold ${iconCls}`}>{icon}</div>
      <h1 className="font-display mt-4 text-3xl font-bold">{title}</h1>
      {lede && <p className="mt-2 text-muted">{lede}</p>}

      {confirmingPayment && <PaymentConfirming hotline={settings.hotline} />}
      {payment === "failed" && awaitingDeposit && holdOpen && <p role="alert" className="mt-3 rounded-xl border border-bad/40 bg-bad/10 px-4 py-2 text-sm text-bad">{t("paymentFailed")}</p>}
      {holdOpen && b.expiresAt && <DepositHold code={b.code} expiresAt={b.expiresAt.toISOString()} rebookHref={rebookHref} />}
      {holdExpired && <div className="mt-4"><Link href={rebookHref} className="btn-primary">{t("rebook")}</Link></div>}
      {pendingDeadline && (
        <p className="mt-4 rounded-xl border border-warn/40 bg-warn/10 px-4 py-3 text-left text-sm">
          {t("pendingConfirmBy", { ...pendingDeadline, phone: settings.hotline })}
        </p>
      )}
      {ended && (
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link href={rebookHref} className="btn-primary">{t("rebook")}</Link>
          <a href={tel} className="btn-outline">{c("call", { phone: settings.hotline })}</a>
        </div>
      )}

      <div className="card mt-6 p-6">
        <div className="text-xs uppercase tracking-wider text-muted">{t("yourCode")}</div>
        <div className="font-display tabular mt-1 text-4xl font-bold text-jade">{b.code}</div>
        {!ended && <CopyCodeButton code={b.code} />}
        {!ended && <div className="mt-2 text-xs text-muted">{t("keepCode")}</div>}
        <dl className="mt-5 grid gap-2 border-t border-line pt-4 text-left text-sm">
          <div className="flex justify-between gap-4"><dt className="text-muted">{t("step1")}</dt><dd className="text-right font-medium">{name}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-muted">{t("step2")}</dt><dd className="text-right font-medium">{formatDateLong(b.date, locale)} · {b.startTime}–{b.endTime}</dd></div>
          {b.staff && <div className="flex justify-between gap-4"><dt className="text-muted">{t("staff")}</dt><dd className="text-right font-medium">{b.staff.name}</dd></div>}
          <div className="flex justify-between gap-4"><dt className="text-muted">{t("phone")}</dt><dd className="tabular text-right font-medium">{phone}</dd></div>
          {b.addons.length > 0 && <div className="flex justify-between gap-4"><dt className="text-muted">{t("addonsLabel")}</dt><dd className="text-right font-medium">{b.addons.map((a) => <div key={a.id}>{locale === "en" ? a.nameEn : a.nameVi} · {formatVND(a.price)}</div>)}</dd></div>}
          {b.customerPackage && <div className="flex justify-between gap-4"><dt className="text-muted">{t("courseLabel")}</dt><dd className="text-right font-medium">{locale === "en" ? b.customerPackage.nameEn : b.customerPackage.nameVi} · {t("coursePrepaid")}</dd></div>}
          <div className="flex justify-between gap-4"><dt className="text-muted">{t("estimate")}</dt><dd className="tabular font-bold text-jade">{formatVND((b.customerPackage ? 0 : b.service.price) + b.addonPrice)}</dd></div>
          {b.depositAmount > 0 && <div className="flex justify-between gap-4"><dt className="text-muted">{t("deposit")}</dt><dd className="tabular text-right font-medium">{formatVND(b.depositAmount)} · {t(`payment.${b.paymentStatus}` as "payment.NONE")}</dd></div>}
          <div className="flex justify-between gap-4"><dt className="text-muted">{t("statusLabel")}</dt><dd><span className={`chip-${b.status.toLowerCase()}`}>{st(b.status as "PENDING")}</span></dd></div>
        </dl>
        {!ended && (
          <AddToCalendar code={b.code} title={t("calendarEvent", { service: name, spa: settings.spaName })} date={b.date} startTime={b.startTime} endTime={b.endTime}
            location={settings.address} description={t("calendarDetails", { code: b.code, phone: settings.hotline })} />
        )}
        <div className="mt-4 border-t border-line pt-4 text-left text-sm">
          <div className="flex justify-between gap-4"><span className="text-muted">{c("address")}</span><span className="text-right font-medium">{settings.address}</span></div>
          <div className="mt-2 flex justify-between gap-4"><span className="text-muted">{c("hotline")}</span><a href={tel} className="font-semibold text-jade">{settings.hotline}</a></div>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center">
        {!ended && <Link href={`/booking/lookup?code=${encodeURIComponent(b.code)}`} className="btn-outline">{t("manageBooking")}</Link>}
        {!ended && zalo && <a href={zalo} target="_blank" rel="noopener noreferrer" className="btn-primary">{t("followOA")}</a>}
        {!ended && <Link href="/booking" className="btn-ghost">{t("bookAnother")}</Link>}
      </div>
    </div>
  );
}
