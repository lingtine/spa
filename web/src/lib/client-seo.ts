import type { Metadata } from "next";
import { locales } from "@/i18n/routing";

/** Pure metadata builder: localized title/description, vi/en alternates and basic Open Graph. */
export function pageMetadata(o: { locale: string; path: string; title: string; description?: string; noindex?: boolean; absoluteTitle?: boolean }): Metadata {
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
    },
    ...(o.noindex ? { robots: { index: false, follow: false } } : {}),
  };
}
