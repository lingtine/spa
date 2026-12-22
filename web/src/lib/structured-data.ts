// Pure schema.org (JSON-LD) builders. Absolute URLs come from NEXT_PUBLIC_SITE_URL,
// so moving to a custom domain only needs that variable changed.
import type { HoursGroup } from "./hours-summary";
import { openingHoursSpec } from "./hours-summary";

export function siteOrigin(): string {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").origin;
  } catch {
    return "http://localhost:3000";
  }
}

export const abs = (path: string) => `${siteOrigin()}${path.startsWith("/") ? path : `/${path}`}`;

type SpaInfo = { spaName: string; hotline: string; address: string };
type Rating = { count: number; average: number };

export function spaJsonLd(o: { locale: string; spa: SpaInfo; hours: HoursGroup[]; rating: Rating; description: string; minPrice?: number; maxPrice?: number }) {
  return {
    "@context": "https://schema.org",
    "@type": "DaySpa",
    "@id": abs("/#spa"),
    name: o.spa.spaName,
    description: o.description,
    url: abs(`/${o.locale}`),
    image: abs("/og.png"),
    logo: abs("/icon.svg"),
    telephone: o.spa.hotline.replace(/[^\d+]/g, ""),
    address: { "@type": "PostalAddress", streetAddress: o.spa.address, addressLocality: "TP. Hồ Chí Minh", addressCountry: "VN" },
    openingHoursSpecification: openingHoursSpec(o.hours),
    ...(o.minPrice && o.maxPrice ? { priceRange: `${o.minPrice.toLocaleString("vi-VN")}₫ – ${o.maxPrice.toLocaleString("vi-VN")}₫` } : {}),
    currenciesAccepted: "VND",
    ...(o.rating.count > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: o.rating.average, reviewCount: o.rating.count, bestRating: 5, worstRating: 1 } } : {}),
  };
}

export function serviceJsonLd(o: { locale: string; slug: string; name: string; description: string; price: number; durationMin: number; category: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: o.name,
    description: o.description,
    serviceType: o.category,
    url: abs(`/${o.locale}/services/${o.slug}`),
    image: abs("/og.png"),
    provider: { "@id": abs("/#spa") },
    areaServed: "TP. Hồ Chí Minh",
    offers: { "@type": "Offer", price: o.price, priceCurrency: "VND", availability: "https://schema.org/InStock", url: abs(`/${o.locale}/booking?service=${o.slug}`) },
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(it.path) })),
  };
}

export function faqJsonLd(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((it) => ({ "@type": "Question", name: it.q, acceptedAnswer: { "@type": "Answer", text: it.a } })),
  };
}

/** Serialises for a <script type="application/ld+json">, escaping "<" so content can't close the tag. */
export function ldString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
