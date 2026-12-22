import { setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import BookingWizard from "@/components/BookingWizard";

export default async function BookingPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ service?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { service } = await searchParams;
  const [services, settings] = await Promise.all([
    prisma.service.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    getSettings(),
  ]);
  const initial = services.find((s) => s.slug === service)?.id ?? null;
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <BookingWizard
        locale={locale}
        initialServiceId={initial}
        services={services.map((s) => ({ id: s.id, slug: s.slug, name: locale === "en" ? s.nameEn : s.nameVi, category: s.category, price: s.price, durationMin: s.durationMin }))}
        hotline={settings.hotline}
        maxAdvanceDays={settings.maxAdvanceDays}
      />
    </div>
  );
}
