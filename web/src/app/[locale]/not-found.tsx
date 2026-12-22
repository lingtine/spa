import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader />
      <main className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <div aria-hidden="true" className="font-display text-6xl font-bold text-jade">404</div>
        <h1 className="font-display mt-4 text-3xl font-bold">{t("title")}</h1>
        <p className="mt-2 text-muted">{t("lede")}</p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Link href="/" className="btn-primary">{t("home")}</Link>
          <Link href="/services" className="btn-outline">{t("services")}</Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
