import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { loadPublicSettings } from "@/lib/client-settings.server";
import { pageMetadata } from "@/lib/client-seo";
import BookingWizard from "@/components/BookingWizard";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return pageMetadata({ locale, path: "/booking", title: t("bookingTitle"), description: t("bookingDescription") });
}

export default async function BookingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [services, settings] = await Promise.all([
    prisma.service.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    loadPublicSettings(),
  ]);
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <BookingWizard
        locale={locale}
        services={services.map((s) => ({ id: s.id, slug: s.slug, name: locale === "en" ? s.nameEn : s.nameVi, category: s.category, price: s.price, durationMin: s.durationMin }))}
        settings={settings}
      />
    </div>
  );
}
