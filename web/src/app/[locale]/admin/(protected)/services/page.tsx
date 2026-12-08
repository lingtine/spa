import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { formatVND } from "@/lib/time";
import { saveServiceAction, toggleServiceAction } from "../../actions";

const CATS = ["massage", "facial", "hair", "body", "nail", "combo"];

export default async function ServicesAdmin({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ edit?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { edit } = await searchParams;
  const t = await getTranslations("admin");
  const cat = await getTranslations("category");
  const services = await prisma.service.findMany({ orderBy: { sortOrder: "asc" } });
  const editing = edit === "new" ? null : services.find((s) => s.id === edit);
  const showForm = edit === "new" || !!editing;
  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <h1 className="font-display text-2xl font-bold">{t("services")}</h1>
        <a href="?edit=new" className="btn-primary">+ {locale === "en" ? "New service" : "Thêm dịch vụ"}</a>
      </div>
      {showForm && (
        <form action={saveServiceAction} className="card mt-4 grid gap-3 p-5 text-sm md:grid-cols-2">
          <input type="hidden" name="locale" value={locale} />
          {editing && <input type="hidden" name="id" value={editing.id} />}
          <div><label className="label">Slug</label><input name="slug" defaultValue={editing?.slug} className="input" required pattern="[a-z0-9-]+" /></div>
          <div><label className="label">Nhóm</label><select name="category" defaultValue={editing?.category || "massage"} className="input">{CATS.map((c) => <option key={c} value={c}>{cat(c as "massage")}</option>)}</select></div>
          <div><label className="label">Tên (VI)</label><input name="nameVi" defaultValue={editing?.nameVi} className="input" required /></div>
          <div><label className="label">Name (EN)</label><input name="nameEn" defaultValue={editing?.nameEn} className="input" required /></div>
          <div><label className="label">Mô tả (VI)</label><textarea name="descVi" defaultValue={editing?.descVi} className="input" rows={2} /></div>
          <div><label className="label">Description (EN)</label><textarea name="descEn" defaultValue={editing?.descEn} className="input" rows={2} /></div>
          <div><label className="label">Giá (VND)</label><input name="price" type="number" step={1000} min={0} defaultValue={editing?.price ?? 0} className="input tabular" required /></div>
          <div><label className="label">Thời lượng (phút)</label><input name="durationMin" type="number" step={15} min={15} defaultValue={editing?.durationMin ?? 60} className="input tabular" required /></div>
          <div><label className="label">Thứ tự</label><input name="sortOrder" type="number" defaultValue={editing?.sortOrder ?? 0} className="input tabular" /></div>
          <div className="flex items-center gap-2 pt-6"><input id="active" type="checkbox" name="active" defaultChecked={editing?.active ?? true} /><label htmlFor="active">Đang bật</label></div>
          <div className="flex gap-2 md:col-span-2"><button className="btn-primary">Lưu</button><a href="?" className="btn-ghost">Đóng</a></div>
        </form>
      )}
      <div className="card mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-jade-soft text-left text-xs uppercase tracking-wider text-jade"><tr><th className="px-3 py-2">#</th><th className="px-3 py-2">Dịch vụ</th><th className="px-3 py-2">Nhóm</th><th className="px-3 py-2 text-right">Giá</th><th className="px-3 py-2 text-right">Phút</th><th className="px-3 py-2">Trạng thái</th><th></th></tr></thead>
          <tbody>
            {services.map((s) => (
              <tr key={s.id} className={`border-t border-line ${s.active ? "" : "opacity-50"}`}>
                <td className="tabular px-3 py-2">{s.sortOrder}</td>
                <td className="px-3 py-2"><div className="font-medium">{s.nameVi}</div><div className="text-xs text-muted">{s.nameEn} · {s.slug}</div></td>
                <td className="px-3 py-2">{cat(s.category as "massage")}</td>
                <td className="tabular px-3 py-2 text-right font-semibold">{formatVND(s.price)}</td>
                <td className="tabular px-3 py-2 text-right">{s.durationMin}</td>
                <td className="px-3 py-2"><form action={toggleServiceAction}><input type="hidden" name="locale" value={locale} /><input type="hidden" name="id" value={s.id} /><button className={s.active ? "chip-confirmed" : "chip-cancelled"}>{s.active ? "Bật" : "Tắt"}</button></form></td>
                <td className="px-3 py-2 text-right"><a href={`?edit=${s.id}`} className="text-jade">Sửa</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
