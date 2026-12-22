import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/lib/client-seo";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { Link } from "@/i18n/navigation";
import ServiceCard from "@/components/ServiceCard";

const REVIEW_KEYS = ["r1", "r2", "r3"] as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return pageMetadata({ locale, path: "/", title: t("homeTitle"), description: t("homeDescription"), absoluteTitle: true });
}

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const c = await getTranslations("common");
  const zaloOA = process.env.NEXT_PUBLIC_ZALO_OA_URL;
  const miniApp = process.env.NEXT_PUBLIC_ZALO_MINIAPP_URL;
  const [featured, settings] = await Promise.all([
    prisma.service.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" }, take: 6 }),
    getSettings(),
  ]);
  const tel = `tel:${settings.hotline.replace(/[^\d+]/g, "")}`;

  return (
    <div className="mx-auto max-w-6xl px-4">
      <section className="grid items-center gap-8 py-12 md:grid-cols-2 md:py-16">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[.14em] text-jade">{t("eyebrow")}</div>
          <h1 className="font-display mt-3 text-4xl font-bold leading-tight md:text-5xl">{t("title")}</h1>
          <p className="mt-4 max-w-prose text-lg text-muted">{t("lede")}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/booking" className="btn-primary">{c("bookNow")}</Link>
            {zaloOA && <a href={zaloOA} target="_blank" rel="noopener noreferrer" className="btn-outline">{c("zaloChat")}</a>}
          </div>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
            <li>✓ {t("trust1")}</li><li>✓ {t("trust2")}</li><li>✓ {t("trust3")}</li>
          </ul>
        </div>
        <div className="card relative overflow-hidden bg-jade-soft p-8">
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-lotus/15" />
          <div className="absolute -bottom-12 -left-6 h-44 w-44 rounded-full bg-jade/15" />
          <div className="relative">
            <div className="chip bg-lotus/15 text-lotus">{t("promoTag")}</div>
            <p className="mt-3 text-lg font-semibold">{t("promo")}</p>
            <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
              <div><dt className="text-muted">{t("infoTitle")}</dt><dd className="font-medium">{settings.openTime} – {settings.closeTime}</dd></div>
              <div><dt className="text-muted">{c("hotline")}</dt><dd className="font-medium"><a href={tel} className="hover:text-jade">{settings.hotline}</a></dd></div>
            </dl>
          </div>
        </div>
      </section>

      <section className="py-8">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-2xl font-bold">{t("featured")}</h2>
          <Link href="/services" className="text-sm font-medium text-jade">{t("allServices")} →</Link>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((s) => <ServiceCard key={s.id} s={s} locale={locale} />)}
        </div>
      </section>

      <section className="py-10">
        <h2 className="font-display text-2xl font-bold">{t("howTitle")}</h2>
        <ol className="mt-5 grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <li key={n} className="card p-5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-jade text-sm font-bold text-white">{n}</div>
              <h3 className="mt-3 font-semibold">{t(`how${n}` as "how1")}</h3>
              <p className="mt-1 text-sm text-muted">{t(`how${n}d` as "how1d")}</p>
            </li>
          ))}
        </ol>
      </section>

      {miniApp && <section className="card grid gap-6 bg-jade p-8 text-white md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <h2 className="font-display text-2xl font-bold">{t("zaloTitle")}</h2>
          <p className="mt-2 max-w-prose text-white/90">{t("zaloLede")}</p>
        </div>
        <a href={miniApp} target="_blank" rel="noopener noreferrer" className="btn bg-white text-jade hover:bg-jade-soft">{c("openMiniApp")}</a>
      </section>}

      <section className="py-10">
        <h2 className="font-display text-2xl font-bold">{t("reviewsTitle")}</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {REVIEW_KEYS.map((k) => (
            <figure key={k} className="card p-5">
              <div className="text-gold" role="img" aria-label={t("fiveStars")}>★★★★★</div>
              <blockquote className="mt-2 text-sm">“{t(`reviews.${k}.text`)}”</blockquote>
              <figcaption className="mt-3 text-xs text-muted">— {t(`reviews.${k}.name`)}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="py-6">
        <h2 className="font-display text-2xl font-bold">{t("infoTitle")}</h2>
        <div className="card mt-4 grid gap-4 p-6 md:grid-cols-3">
          <div><div className="text-sm text-muted">{t("infoTitle")}</div><div className="font-medium">{t("hours", { open: settings.openTime, close: settings.closeTime })}</div></div>
          <div><div className="text-sm text-muted">{c("address")}</div><div className="font-medium">{settings.address}</div><div className="text-sm text-muted">{t("parking")}</div></div>
          <div><div className="text-sm text-muted">{c("hotline")}</div><a href={tel} className="font-medium text-jade">{settings.hotline}</a></div>
        </div>
      </section>
    </div>
  );
}
