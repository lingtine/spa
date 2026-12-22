import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Playfair_Display } from "next/font/google";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import "../globals.css";

const body = Be_Vietnam_Pro({ subsets: ["vietnamese", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-body" });
const display = Playfair_Display({ subsets: ["vietnamese", "latin"], weight: ["600", "700"], variable: "--font-display" });

function siteUrl() {
  try { return new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"); } catch { return new URL("http://localhost:3000"); }
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: hasLocale(routing.locales, locale) ? locale : routing.defaultLocale, namespace: "meta" });
  return {
    metadataBase: siteUrl(),
    applicationName: "Sen Spa",
    title: { default: "Sen Spa", template: "%s · Sen Spa" },
    description: t("siteDescription"),
    keywords: t("keywords").split(",").map((k) => k.trim()),
    openGraph: { images: [{ url: "/og.png", width: 1200, height: 630, alt: "Sen Spa" }] },
    twitter: { card: "summary_large_image", images: ["/og.png"] },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = { themeColor: "#1f6f5c", width: "device-width", initialScale: 1 };


// Pages read D1 at request time (bindings are not available at build). Public data is
// memoised per isolate in lib/public-data.ts, so most views do not hit the database.
export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return (
    <html lang={locale} className={`${body.variable} ${display.variable}`} suppressHydrationWarning>
      <body>
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
