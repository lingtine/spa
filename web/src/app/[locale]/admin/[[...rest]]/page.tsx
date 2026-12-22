import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** The old in-app admin was removed; the admin SPA lives in `admin/`. */
export default async function AdminMoved({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const url = process.env.NEXT_PUBLIC_ADMIN_URL;
  if (url) redirect(url);
  const t = await getTranslations("adminMoved");
  const c = await getTranslations("notFound");
  return (
    <main className="mx-auto flex min-h-full max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      <h1 className="font-display text-3xl font-bold">{t("title")}</h1>
      <p className="mt-3 text-muted">{t("lede")}</p>
      <Link href="/" className="btn-primary mt-6">{c("home")}</Link>
    </main>
  );
}
