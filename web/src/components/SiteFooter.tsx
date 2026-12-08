import { getTranslations } from "next-intl/server";
import { getSettings } from "@/lib/settings";
import { Link } from "@/i18n/navigation";

export default async function SiteFooter() {
  const s = await getSettings();
  const t = await getTranslations("home");
  const c = await getTranslations("common");
  return (
    <footer className="mt-16 border-t border-line bg-paper">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <div className="font-display text-lg font-bold text-jade">{s.spaName}</div>
          <p className="mt-2 text-sm text-muted">{s.address}</p>
          <p className="text-sm text-muted">{t("hours", { open: s.openTime, close: s.closeTime })}</p>
        </div>
        <div className="text-sm">
          <div className="font-semibold">Hotline</div>
          <a href={`tel:${s.hotline.replace(/\s/g, "")}`} className="text-jade">{s.hotline}</a>
          <div className="mt-2"><a href={process.env.NEXT_PUBLIC_ZALO_OA_URL || "#"} className="text-jade">{c("zaloChat")}</a></div>
        </div>
        <div className="text-sm">
          <Link href="/booking/lookup" className="text-jade">{c("lookup")}</Link>
          <div className="mt-2"><Link href="/admin" className="text-muted hover:text-jade">Admin</Link></div>
        </div>
      </div>
      {/* Mobile sticky actions */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-line bg-paper p-3 sm:hidden">
        <a href={`tel:${s.hotline.replace(/\s/g, "")}`} className="btn-outline flex-1">{c("call", { phone: s.hotline })}</a>
        <Link href="/booking" className="btn-primary flex-1">{c("bookNow")}</Link>
      </div>
      <div className="h-16 sm:hidden" />
    </footer>
  );
}
