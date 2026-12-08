import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import ServiceCard from "@/components/ServiceCard";

export default async function ServicesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("services");
  const cat = await getTranslations("category");
  const services = await prisma.service.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }] });
  const groups = new Map<string, typeof services>();
  for (const s of services) groups.set(s.category, [...(groups.get(s.category) || []), s]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-bold">{t("title")}</h1>
      <p className="mt-2 text-muted">{t("lede")}</p>
      <nav className="mt-6 flex flex-wrap gap-2 text-sm">
        {[...groups.keys()].map((k) => <a key={k} href={`#${k}`} className="chip border border-line bg-paper px-3 py-1 hover:border-jade">{cat.has(k) ? cat(k as "massage") : k}</a>)}
      </nav>
      {[...groups.entries()].map(([k, list]) => (
        <section key={k} id={k} className="scroll-mt-24 py-8">
          <h2 className="font-display text-2xl font-bold">{cat.has(k) ? cat(k as "massage") : k}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((s) => <ServiceCard key={s.id} s={s} locale={locale} />)}
          </div>
        </section>
      ))}
    </div>
  );
}
