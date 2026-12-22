import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import LookupForm from "@/components/LookupForm";
import { loadPublicSettings } from "@/lib/client-settings.server";
import { pageMetadata } from "@/lib/client-seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return pageMetadata({ locale, path: "/booking/lookup", title: t("lookupTitle"), description: t("lookupDescription"), noindex: true });
}

export default async function LookupPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ code?: string; payment?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [{ code, payment }, settings] = await Promise.all([searchParams, loadPublicSettings()]);
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 md:py-14">
      <LookupForm locale={locale} settings={settings} initialCode={typeof code === "string" ? code.slice(0, 20) : ""} paymentInvalid={payment === "invalid"} />
    </div>
  );
}
