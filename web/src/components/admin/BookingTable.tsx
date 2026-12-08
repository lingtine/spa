import type { Booking, Service } from "@prisma/client";
import { getTranslations } from "next-intl/server";
import StatusActions from "./StatusActions";
import { formatVND } from "@/lib/time";

export default async function BookingTable({ bookings, locale, showDate = false }: { bookings: (Booking & { service: Service })[]; locale: string; showDate?: boolean }) {
  const t = await getTranslations("admin");
  const st = await getTranslations("status");
  const labels = { confirm: t("actions.confirm"), cancel: t("actions.cancel"), complete: t("actions.complete"), noShow: t("actions.noShow"), sure: locale === "en" ? "Cancel and notify via ZNS?" : "Hủy và gửi ZNS báo hủy?", yes: locale === "en" ? "Yes, cancel" : "Hủy lịch", no: locale === "en" ? "Keep" : "Giữ lại" };
  if (bookings.length === 0) return <div className="card p-6 text-sm text-muted">{t("noBookings")}</div>;
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-jade-soft text-left text-xs uppercase tracking-wider text-jade">
          <tr>{showDate && <th className="px-3 py-2">{t("date")}</th>}<th className="px-3 py-2">{t("time")}</th><th className="px-3 py-2">{t("customer")}</th><th className="px-3 py-2">{t("service")}</th><th className="px-3 py-2">{locale === "en" ? "Status" : "Trạng thái"}</th><th className="px-3 py-2"></th></tr>
        </thead>
        <tbody>
          {bookings.map((b) => (
            <tr key={b.id} className="border-t border-line align-top">
              {showDate && <td className="tabular px-3 py-2.5 whitespace-nowrap">{b.date}</td>}
              <td className="tabular px-3 py-2.5 whitespace-nowrap font-semibold">{b.startTime}<span className="text-muted">–{b.endTime}</span></td>
              <td className="px-3 py-2.5"><div className="font-medium">{b.customerName}</div><div className="tabular text-xs text-muted">{b.phone} · {t(`source.${b.source}` as "source.WEB")}</div>{b.note && <div className="text-xs text-muted">“{b.note}”</div>}</td>
              <td className="px-3 py-2.5"><div>{locale === "en" ? b.service.nameEn : b.service.nameVi}</div><div className="tabular text-xs text-muted">{formatVND(b.service.price)} · {b.code}</div></td>
              <td className="px-3 py-2.5"><span className={`chip-${b.status.toLowerCase()}`}>{st(b.status as "PENDING")}</span></td>
              <td className="px-3 py-2.5"><StatusActions id={b.id} status={b.status} locale={locale} labels={labels} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
