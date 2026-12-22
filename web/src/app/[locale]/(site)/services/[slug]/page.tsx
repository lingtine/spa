import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/lib/client-seo";
import { notFound } from "next/navigation";
import { publicService, publicServices } from "@/lib/public-data";
import { breadcrumbJsonLd, serviceJsonLd } from "@/lib/structured-data";
import { Link } from "@/i18n/navigation";
import { formatVND } from "@/lib/time";
import ServiceCard from "@/components/ServiceCard";
import ServiceMedia from "@/components/ServiceMedia";
import JsonLd from "@/components/JsonLd";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const s = await publicService(slug);
  if (!s) return { title: t("notFoundTitle"), robots: { index: false } };
  const name = locale === "en" ? s.nameEn : s.nameVi;
  const desc = (locale === "en" ? s.descEn : s.descVi).trim();
  return pageMetadata({
    locale, path: `/services/${s.slug}`, title: name, image: s.imageUrl ?? undefined,
    description: desc ? desc.slice(0, 160) : t("serviceDescription", { name, duration: s.durationMin, price: formatVND(s.price) }),
  });
}

export default async function ServiceDetail({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("services");
  const c = await getTranslations("common");
  const cat = await getTranslations("category");
  const [s, all] = await Promise.all([publicService(slug), publicServices()]);
  if (!s) notFound();
  const name = locale === "en" ? s.nameEn : s.nameVi;
  const desc = locale === "en" ? s.descEn : s.descVi;
  const catName = cat.has(s.category) ? cat(s.category as "massage") : s.category;
  const steps = t.has(`steps.${s.category}`) ? (t.raw(`steps.${s.category}`) as string[]) : (t.raw("steps.combo") as string[]);
  // Same category first, then the rest, for internal links.
  const related = [...all.filter((x) => x.id !== s.id && x.category === s.category), ...all.filter((x) => x.id !== s.id && x.category !== s.category)].slice(0, 3);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <JsonLd data={serviceJsonLd({ locale, slug: s.slug, name, description: desc, price: s.price, durationMin: s.durationMin, category: catName })} />
      <JsonLd data={breadcrumbJsonLd([
        { name: t("breadcrumbHome"), path: `/${locale}` },
        { name: c("services"), path: `/${locale}/services` },
        { name, path: `/${locale}/services/${s.slug}` },
      ])} />

      <nav aria-label="breadcrumb" className="text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li><Link href="/" className="hover:text-jade">{t("breadcrumbHome")}</Link></li>
          <li aria-hidden="true">/</li>
          <li><Link href="/services" className="hover:text-jade">{c("services")}</Link></li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">{name}</li>
        </ol>
      </nav>

      <div className="mt-6 grid gap-8 md:grid-cols-2 md:items-start">
        <div className="animate-hero-img overflow-hidden rounded-3xl shadow-lg shadow-jade/10">
          <ServiceMedia s={s} alt={name} priority className="aspect-[4/3] h-full w-full object-cover" />
        </div>
        <div className="rise">
          <div className="chip bg-jade-soft text-jade">{catName}</div>
          <h1 className="font-display mt-3 text-3xl font-bold md:text-4xl">{name}</h1>
          <div className="mt-5 flex flex-wrap gap-8 text-sm">
            <div><div className="text-muted">{c("price")}</div><div className="tabular text-2xl font-bold text-jade">{formatVND(s.price)}</div></div>
            <div><div className="text-muted">{c("duration")}</div><div className="text-2xl font-bold">{c("minutes", { n: s.durationMin })}</div></div>
          </div>
          <p className="mt-5 max-w-prose text-base leading-relaxed">{desc}</p>
          {s.addonList.length > 0 && (
            <div className="mt-6 rounded-2xl border border-line bg-paper p-4">
              <div className="text-sm font-semibold">{t("addonsTitle")}</div>
              <p className="mt-0.5 text-xs text-muted">{t("addonsLede")}</p>
              <ul className="mt-3 grid gap-2 text-sm">
                {s.addonList.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-3">
                    <span>+ {locale === "en" ? a.nameEn : a.nameVi} <span className="text-muted">· {c("minutes", { n: a.durationMin })}</span></span>
                    <span className="tabular font-semibold text-jade">{formatVND(a.price)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Link href={`/booking?service=${s.slug}`} className="btn-primary mt-7 px-7 py-3 text-base">{t("bookThis")}</Link>
        </div>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-[1.4fr_1fr]">
        <section className="reveal card p-6">
          <h2 className="font-display text-xl font-bold">{t("stepsTitle")}</h2>
          <ol className="mt-4 grid gap-3">
            {steps.map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-jade-soft text-xs font-bold text-jade">{i + 1}</span>
                <span className="pt-0.5 text-sm">{step}</span>
              </li>
            ))}
          </ol>
        </section>
        <section className="reveal card bg-jade-soft/60 p-6" style={{ "--reveal-delay": "80ms" } as React.CSSProperties}>
          <h2 className="font-display text-xl font-bold">{t("notesTitle")}</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">{t("notes")}</p>
        </section>
      </div>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="reveal font-display text-2xl font-bold">{t("related")}</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r, i) => (
              <div key={r.id} className="reveal" style={{ "--reveal-delay": `${i * 70}ms` } as React.CSSProperties}>
                <ServiceCard s={r} locale={locale} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
