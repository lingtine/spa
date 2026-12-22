import type { Metadata } from "next";
import { cache } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/lib/client-seo";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/navigation";
import { formatVND } from "@/lib/time";

const findService = cache((slug: string) => prisma.service.findUnique({ where: { slug } }));

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const s = await findService(slug);
  if (!s || !s.active) return { title: t("notFoundTitle"), robots: { index: false } };
  const name = locale === "en" ? s.nameEn : s.nameVi;
  const desc = (locale === "en" ? s.descEn : s.descVi).trim();
  return pageMetadata({
    locale, path: `/services/${s.slug}`, title: name,
    description: desc ? desc.slice(0, 160) : t("serviceDescription", { name, duration: s.durationMin, price: formatVND(s.price) }),
  });
}

export default async function ServiceDetail({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("services");
  const c = await getTranslations("common");
  const cat = await getTranslations("category");
  const s = await findService(slug);
  if (!s || !s.active) notFound();
  const name = locale === "en" ? s.nameEn : s.nameVi;
  const desc = locale === "en" ? s.descEn : s.descVi;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/services" className="text-sm text-muted hover:text-jade">← {c("services")}</Link>
      <div className="chip mt-4 bg-jade-soft text-jade">{cat.has(s.category) ? cat(s.category as "massage") : s.category}</div>
      <h1 className="font-display mt-2 text-3xl font-bold">{name}</h1>
      <div className="mt-4 flex flex-wrap gap-6 text-sm">
        <div><div className="text-muted">{c("price")}</div><div className="tabular text-2xl font-bold text-jade">{formatVND(s.price)}</div></div>
        <div><div className="text-muted">{c("duration")}</div><div className="text-2xl font-bold">{c("minutes", { n: s.durationMin })}</div></div>
      </div>
      <p className="mt-6 max-w-prose text-base leading-relaxed">{desc}</p>
      <Link href={`/booking?service=${s.slug}`} className="btn-primary mt-8">{t("bookThis")}</Link>
    </div>
  );
}
