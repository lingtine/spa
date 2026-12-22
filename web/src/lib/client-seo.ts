import type { Metadata } from "next";
import { locales } from "@/i18n/routing";

/** Pure metadata builder: localized title/description, vi/en alternates and basic Open Graph. */
export function pageMetadata(o: { locale: string; path: string; title: string; description?: string; noindex?: boolean; absoluteTitle?: boolean; image?: string }): Metadata {
  const path = o.path === "/" ? "" : o.path;
  const languages = Object.fromEntries(locales.map((l) => [l, `/${l}${path}`]));
  return {
    title: o.absoluteTitle ? { absolute: o.title } : o.title,
    description: o.description,
    alternates: { canonical: `/${o.locale}${path}`, languages: { ...languages, "x-default": `/vi${path}` } },
    openGraph: {
      type: "website",
      siteName: "Sen Spa",
      title: o.title,
      description: o.description,
      url: `/${o.locale}${path}`,
      locale: o.locale === "en" ? "en_US" : "vi_VN",
      alternateLocale: o.locale === "en" ? ["vi_VN"] : ["en_US"],
      // Page metadata replaces the layout's openGraph object, so the share image is repeated here.
      images: [{ url: o.image ?? "/og.png", width: 1200, height: 630, alt: o.title }],
    },
    twitter: { card: "summary_large_image", title: o.title, description: o.description, images: [o.image ?? "/og.png"] },
    ...(o.noindex ? { robots: { index: false, follow: false } } : {}),
  };
}
