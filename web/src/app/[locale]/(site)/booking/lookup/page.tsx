import { setRequestLocale } from "next-intl/server";
import LookupForm from "@/components/LookupForm";
import { getSettings } from "@/lib/settings";

export default async function LookupPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <LookupForm locale={locale} hotline={s.hotline} maxAdvanceDays={s.maxAdvanceDays} />
    </div>
  );
}
