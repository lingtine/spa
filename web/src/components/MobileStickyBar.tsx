"use client";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

/** Call + book bar on phones; hidden inside the booking flow, where it would cover the wizard. */
export default function MobileStickyBar({ hotline }: { hotline: string }) {
  const c = useTranslations("common");
  const pathname = usePathname();
  if (pathname.startsWith("/booking")) return null;
  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-line bg-paper p-3 sm:hidden">
        <a href={`tel:${hotline.replace(/[^\d+]/g, "")}`} className="btn-outline flex-1">{c("call", { phone: hotline })}</a>
        <Link href="/booking" className="btn-primary flex-1">{c("bookNow")}</Link>
      </div>
      <div className="h-16 sm:hidden" />
    </>
  );
}
