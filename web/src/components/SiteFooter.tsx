import { getTranslations } from "next-intl/server";
import { getSettings } from "@/lib/settings";
import { Link } from "@/i18n/navigation";
import MobileStickyBar from "./MobileStickyBar";

export default async function SiteFooter() {
  const s = await getSettings();
  const t = await getTranslations("home");
  const c = await getTranslations("common");
  const zalo = process.env.NEXT_PUBLIC_ZALO_OA_URL;
  return (
    <footer className="mt-16 border-t border-line bg-paper">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <div className="font-display text-lg font-bold text-jade">{s.spaName}</div>
          <p className="mt-2 text-sm text-muted"><span className="sr-only">{c("address")}: </span>{s.address}</p>
          <p className="text-sm text-muted">{t("hours", { open: s.openTime, close: s.closeTime })}</p>
        </div>
        <div className="text-sm">
          <div className="font-semibold">{c("hotline")}</div>
          <a href={`tel:${s.hotline.replace(/[^\d+]/g, "")}`} className="text-jade">{s.hotline}</a>
          {zalo && <div className="mt-2"><a href={zalo} target="_blank" rel="noopener noreferrer" className="text-jade">{c("zaloChat")}</a></div>}
        </div>
        <div className="text-sm">
          <ul className="grid gap-2">
            <li><Link href="/services" className="text-jade">{c("services")}</Link></li>
            <li><Link href="/booking/lookup" className="text-jade">{c("lookup")}</Link></li>
          </ul>
        </div>
      </div>
      <MobileStickyBar hotline={s.hotline} />
    </footer>
  );
}
