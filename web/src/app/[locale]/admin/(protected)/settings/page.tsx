import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { addDayOffAction, removeDayOffAction, saveSettingsAction } from "../../actions";

export default async function SettingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");
  const [s, dayOffs] = await Promise.all([getSettings(), prisma.dayOff.findMany({ orderBy: { date: "asc" } })]);
  const F = ({ name, label, type = "text", step, min }: { name: keyof typeof s; label: string; type?: string; step?: number; min?: number }) => (
    <div><label className="label" htmlFor={name}>{label}</label><input id={name} name={name} type={type} step={step} min={min} defaultValue={String(s[name])} className="input tabular" required /></div>
  );
  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-2xl font-bold">{t("settings")}</h1>
      <form action={saveSettingsAction} className="card mt-4 grid gap-4 p-5 text-sm md:grid-cols-2">
        <input type="hidden" name="locale" value={locale} />
        <F name="spaName" label="Tên spa" /><F name="hotline" label="Hotline" />
        <div className="md:col-span-2"><F name="address" label="Địa chỉ" /></div>
        <F name="openTime" label="Giờ mở cửa" type="time" /><F name="closeTime" label="Giờ đóng cửa" type="time" />
        <F name="slotMinutes" label="Độ dài slot (phút)" type="number" step={5} min={10} /><F name="capacity" label="Số khách cùng lúc (sức chứa)" type="number" min={1} />
        <F name="bookingLeadMin" label="Phải đặt trước (phút)" type="number" min={0} /><F name="cancelLeadMin" label="Khách tự hủy trước (phút)" type="number" min={0} />
        <F name="reminderHoursBefore" label="Nhắc lịch trước (giờ)" type="number" min={1} />
        <div className="md:col-span-2"><button className="btn-primary">Lưu cài đặt</button></div>
      </form>
      <h2 className="mt-8 text-lg font-semibold">Ngày nghỉ</h2>
      <form action={addDayOffAction} className="card mt-3 flex flex-wrap items-end gap-3 p-4 text-sm">
        <input type="hidden" name="locale" value={locale} />
        <div><label className="label" htmlFor="date">Ngày</label><input id="date" type="date" name="date" className="input" required /></div>
        <div className="flex-1"><label className="label" htmlFor="reason">Lý do</label><input id="reason" name="reason" className="input" placeholder="Nghỉ Tết, bảo trì…" /></div>
        <button className="btn-outline">Thêm</button>
      </form>
      <ul className="mt-3 grid gap-2 text-sm">
        {dayOffs.map((d) => (
          <li key={d.id} className="card flex items-center justify-between px-4 py-2"><span className="tabular"><b>{d.date}</b> {d.reason && <span className="text-muted">· {d.reason}</span>}</span>
            <form action={removeDayOffAction}><input type="hidden" name="locale" value={locale} /><input type="hidden" name="id" value={d.id} /><button className="text-bad">Xóa</button></form></li>
        ))}
        {dayOffs.length === 0 && <li className="text-muted">Chưa có ngày nghỉ.</li>}
      </ul>
    </div>
  );
}
