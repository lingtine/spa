import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { znsMode } from "@/lib/zns/client";
import { resendAction, runRemindersAction } from "../../actions";

export default async function NotificationsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");
  const list = await prisma.notification.findMany({ include: { booking: { include: { service: true } } }, orderBy: { createdAt: "desc" }, take: 100 });
  const tone: Record<string, string> = { SENT: "chip-completed", MOCK: "chip-confirmed", FAILED: "chip-cancelled" };
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-display text-2xl font-bold">{t("notifications")}</h1><div className="text-sm text-muted">{t("znsMode")}: <b>{znsMode()}</b> · {znsMode() === "mock" ? "Không gọi Zalo, chỉ ghi log." : "Gửi thật qua Zalo OA."}</div></div>
        <form action={runRemindersAction}><input type="hidden" name="locale" value={locale} /><button className="btn-outline">{t("runReminders")}</button></form>
      </div>
      {list.length === 0 ? <div className="card mt-4 p-6 text-sm text-muted">{t("noNotifications")}</div> : (
        <div className="card mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-jade-soft text-left text-xs uppercase tracking-wider text-jade"><tr><th className="px-3 py-2">Lúc</th><th className="px-3 py-2">Loại</th><th className="px-3 py-2">Khách</th><th className="px-3 py-2">Lịch</th><th className="px-3 py-2">Kết quả</th><th></th></tr></thead>
            <tbody>
              {list.map((n) => (
                <tr key={n.id} className="border-t border-line align-top">
                  <td className="tabular whitespace-nowrap px-3 py-2 text-xs text-muted">{n.createdAt.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</td>
                  <td className="px-3 py-2 font-semibold">{n.type}</td>
                  <td className="px-3 py-2"><div>{n.booking.customerName}</div><div className="tabular text-xs text-muted">{n.booking.phone}</div></td>
                  <td className="px-3 py-2"><div>{n.booking.service.nameVi}</div><div className="tabular text-xs text-muted">{n.booking.date} {n.booking.startTime} · {n.booking.code}</div></td>
                  <td className="px-3 py-2"><span className={tone[n.status] || "chip"}>{n.status}</span><details className="mt-1 text-xs text-muted"><summary className="cursor-pointer">payload</summary><pre className="max-w-xs overflow-x-auto whitespace-pre-wrap">{n.payload}{"\n"}{n.response}</pre></details></td>
                  <td className="px-3 py-2"><form action={resendAction}><input type="hidden" name="locale" value={locale} /><input type="hidden" name="id" value={n.id} /><button className="btn-ghost px-3 py-1 text-xs">{t("actions.resend")}</button></form></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
