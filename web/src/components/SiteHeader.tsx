import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import LocaleSwitcher from "./LocaleSwitcher";
import MobileMenu from "./MobileMenu";
import { Suspense } from "react";

export default async function SiteHeader() {
  const t = await getTranslations("nav");
  const c = await getTranslations("common");
  return (
    <header className="site-header sticky top-0 z-30 border-b border-transparent bg-bg/80 backdrop-blur-md transition-[box-shadow,border-color,background-color] duration-300 ease-soft">
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="font-display text-xl font-bold text-jade">{c("brand")}</Link>
        <nav aria-label={t("mainMenu")} className="hidden items-center gap-6 text-sm font-medium md:flex">
          <Link href="/" className="nav-link">{t("home")}</Link>
          <Link href="/services" className="nav-link">{t("services")}</Link>
          <Link href="/booking/lookup" className="nav-link">{t("lookup")}</Link>
        </nav>
        <div className="flex items-center gap-2">
          <Suspense><LocaleSwitcher className="hidden md:inline-flex" /></Suspense>
          <Link href="/booking" className="btn-primary hidden sm:inline-flex">{c("bookNow")}</Link>
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
