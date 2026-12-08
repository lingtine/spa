"use client";
import { useActionState, useState } from "react";
import { manualBookingAction } from "@/app/[locale]/admin/actions";

export default function ManualBookingForm({ locale, services, label }: { locale: string; services: { id: string; name: string; durationMin: number }[]; label: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(manualBookingAction, {});
  const err: Record<string, string> = { SLOT_TAKEN: "Khung giờ đã kín.", validation: "Thiếu hoặc sai thông tin (SĐT 10 số).", DAY_OFF: "Ngày nghỉ.", server: "Lỗi hệ thống." };
  return (
    <div>
      <button type="button" className="btn-outline" onClick={() => setOpen((o) => !o)}>{label}</button>
      {open && (
        <form action={action} className="card absolute right-4 z-20 mt-2 grid w-80 gap-3 p-4 text-sm shadow-lg md:right-8">
          <input type="hidden" name="locale" value={locale} />
          <select name="serviceId" className="input" required>{services.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.durationMin}′)</option>)}</select>
          <div className="grid grid-cols-2 gap-2"><input type="date" name="date" className="input" required /><input type="time" name="startTime" step={900} className="input" required /></div>
          <input name="customerName" placeholder="Tên khách" className="input" required />
          <input name="phone" placeholder="SĐT (10 số)" inputMode="numeric" className="input" required />
          <input name="note" placeholder="Ghi chú" className="input" />
          {state?.error && <div className="text-xs text-bad">{err[state.error] || state.error}</div>}
          {state?.ok && <div className="text-xs text-ok">Đã tạo và xác nhận.</div>}
          <div className="flex gap-2"><button className="btn-primary" disabled={pending}>Lưu</button><button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Đóng</button></div>
        </form>
      )}
    </div>
  );
}
