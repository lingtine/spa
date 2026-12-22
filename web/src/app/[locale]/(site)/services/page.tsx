import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/lib/client-seo";
import { publicServices } from "@/lib/public-data";
import ServiceCard from "@/components/ServiceCard";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return pageMetadata({ locale, path: "/services", title: t("servicesTitle"), description: t("servicesDescription") });
}

export default async function ServicesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("services");
  const cat = await getTranslations("category");
  const services = await publicServices();
  const groups = new Map<string, typeof services>();
  for (const s of services) groups.set(s.category, [...(groups.get(s.category) || []), s]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="rise">
        <h1 className="font-display text-3xl font-bold md:text-4xl">{t("title")}</h1>
        <p className="mt-2 text-muted">{t("lede")}</p>
      </div>
      <nav className="sticky top-[57px] z-20 -mx-4 mt-6 flex gap-2 overflow-x-auto bg-bg/90 px-4 py-2 text-sm backdrop-blur [scrollbar-width:none]">
        {[...groups.keys()].map((k) => <a key={k} href={`#${k}`} className="chip min-h-10 shrink-0 border border-line bg-paper px-4 py-2 text-sm transition-colors duration-200 hover:border-jade hover:text-jade">{cat.has(k) ? cat(k as "massage") : k}</a>)}
      </nav>
      {[...groups.entries()].map(([k, list]) => (
        <section key={k} id={k} className="scroll-mt-32 py-8">
          <h2 className="reveal font-display text-2xl font-bold">{cat.has(k) ? cat(k as "massage") : k}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((s, i) => <div key={s.id} className="reveal" style={{ "--reveal-delay": `${i * 70}ms` } as CSSProperties}><ServiceCard s={s} locale={locale} /></div>)}
          </div>
        </section>
      ))}
    </div>
  );
}
