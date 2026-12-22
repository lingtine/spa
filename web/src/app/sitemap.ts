import type { MetadataRoute } from "next";
import { locales } from "@/i18n/routing";
import { publicServices } from "@/lib/public-data";
import { abs } from "@/lib/structured-data";

export const dynamic = "force-dynamic";

/** Public pages in every locale, with vi/en alternates. URLs follow NEXT_PUBLIC_SITE_URL. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const services = await publicServices();
  const lastService = services.reduce((d, s) => (s.updatedAt > d ? s.updatedAt : d), new Date(0));
  const entry = (path: string, lastModified: Date, priority: number, changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]) =>
    locales.map((l) => ({
      url: abs(`/${l}${path}`),
      lastModified,
      changeFrequency,
      priority,
      alternates: { languages: Object.fromEntries(locales.map((x) => [x, abs(`/${x}${path}`)])) },
    }));
  return [
    ...entry("", lastService, 1, "weekly"),
    ...entry("/services", lastService, 0.9, "weekly"),
    ...services.flatMap((s) => entry(`/services/${s.slug}`, s.updatedAt, 0.8, "monthly")),
    ...entry("/booking", lastService, 0.7, "monthly"),
  ];
}
