import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/lib/client-seo";
import { publicHours, publicReviews, publicServices, publicSettings } from "@/lib/public-data";
import { groupHours, isOpenOn } from "@/lib/hours-summary";
import { faqJsonLd, spaJsonLd } from "@/lib/structured-data";
import { Link } from "@/i18n/navigation";
import ServiceCard from "@/components/ServiceCard";
import HeroArt from "@/components/HeroArt";
import OpeningHours from "@/components/OpeningHours";
import JsonLd from "@/components/JsonLd";

const STATIC_REVIEWS = ["r1", "r2", "r3"] as const;
const FAQ_KEYS = ["q1", "q2", "q3", "q4", "q5"] as const;

/** Staggered scroll reveal: CSS reads --reveal-delay. */
const delay = (i: number) => ({ "--reveal-delay": `${i * 70}ms` }) as CSSProperties;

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
  const m = await getTranslations("meta");
  const zaloOA = process.env.NEXT_PUBLIC_ZALO_OA_URL;
  const miniApp = process.env.NEXT_PUBLIC_ZALO_MINIAPP_URL;
  const [services, settings, hours, reviews] = await Promise.all([publicServices(), publicSettings(), publicHours(), publicReviews()]);
  const featured = services.slice(0, 6);
  const groups = groupHours(hours, settings);
  const tel = `tel:${settings.hotline.replace(/[^\d+]/g, "")}`;
  const prices = services.map((s) => s.price);
  const faq = FAQ_KEYS.map((k) => ({ q: t(`faq.${k}.q`), a: t(`faq.${k}.a`) }));
  const hasRating = reviews.count > 0;

  return (
    <div className="mx-auto max-w-6xl px-4">
      <JsonLd data={spaJsonLd({ locale, spa: settings, hours: groups, rating: reviews, description: m("homeDescription"), minPrice: Math.min(...prices), maxPrice: Math.max(...prices) })} />
      <JsonLd data={faqJsonLd(faq)} />

      {/* Hero */}
      <section className="grid items-center gap-10 py-10 md:grid-cols-[1.05fr_1fr] md:py-16">
        <div className="rise">
          <div className="text-xs font-semibold uppercase tracking-[.14em] text-jade">{t("eyebrow")}</div>
          <h1 className="font-display mt-3 text-4xl font-bold leading-tight md:text-5xl">{t("title")}</h1>
          <p className="mt-4 max-w-prose text-lg text-muted">{t("lede")}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href="/booking" className="btn-primary px-6 py-3 text-base">{c("bookNow")}</Link>
            {zaloOA && <a href={zaloOA} target="_blank" rel="noopener noreferrer" className="btn-outline px-6 py-3 text-base">{c("zaloChat")}</a>}
          </div>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
            {hasRating && (
              <li className="flex items-center gap-1.5 font-medium text-ink">
                <span className="text-gold" aria-hidden="true">★</span>{t("ratingShort", { avg: reviews.average.toLocaleString(locale), count: reviews.count })}
              </li>
            )}
            <li>✓ {isOpenOn(hours, 0) ? t("trust1") : t("trust1Alt")}</li>
            <li>✓ {t("trust2")}</li>
            <li>✓ {t("trust3")}</li>
          </ul>
        </div>

        <div className="relative">
          <div className="animate-float absolute -right-6 -top-6 h-32 w-32 rounded-full bg-lotus/15 blur-xl" aria-hidden="true" />
          <div className="animate-float-slow absolute -bottom-8 -left-8 h-40 w-40 rounded-full bg-jade/15 blur-xl" aria-hidden="true" />
          <figure className="animate-hero-img relative overflow-hidden rounded-[2rem] shadow-xl shadow-jade/10">
            <HeroArt className="block h-auto w-full" />
            <figcaption className="sr-only">{t("heroAlt")}</figcaption>
          </figure>
          <div className="card relative mx-4 -mt-10 p-4 shadow-lg shadow-ink/5 sm:absolute sm:-bottom-8 sm:left-4 sm:mx-0 sm:mt-0 sm:w-72 md:-left-6" style={{ animation: "rise .8s var(--ease-soft) .45s both" }}>
            <div className="chip bg-lotus/15 text-lotus">{t("promoTag")}</div>
            <p className="mt-2 text-sm font-semibold">{t("promo")}</p>
            <a href={tel} className="mt-2 inline-block text-sm font-medium text-jade hover:underline">{c("hotline")}: {settings.hotline}</a>
          </div>
        </div>
      </section>

      {/* Featured services */}
      <section className="pt-14 pb-8">
        <div className="reveal flex items-end justify-between gap-4">
          <h2 className="font-display text-2xl font-bold md:text-3xl">{t("featured")}</h2>
          <Link href="/services" className="group text-sm font-medium text-jade">{t("allServices")} <span className="inline-block transition-transform duration-300 ease-soft group-hover:translate-x-1">→</span></Link>
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((s, i) => (
            <div key={s.id} className="reveal" style={delay(i)}>
              <ServiceCard s={s} locale={locale} />
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="py-10">
        <h2 className="reveal font-display text-2xl font-bold md:text-3xl">{t("howTitle")}</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((n, i) => (
            <li key={n} className="reveal card card-lift p-6" style={delay(i)}>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-jade text-sm font-bold text-white">{n}</div>
              <h3 className="mt-3 font-semibold">{t(`how${n}` as "how1")}</h3>
              <p className="mt-1 text-sm text-muted">{t(`how${n}d` as "how1d")}</p>
            </li>
          ))}
        </ol>
      </section>

      {miniApp && (
        <section className="reveal card grid gap-6 overflow-hidden bg-jade p-8 text-white md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <h2 className="font-display text-2xl font-bold">{t("zaloTitle")}</h2>
            <p className="mt-2 max-w-prose text-white/90">{t("zaloLede")}</p>
          </div>
          <a href={miniApp} target="_blank" rel="noopener noreferrer" className="btn bg-white text-jade hover:bg-jade-soft">{c("openMiniApp")}</a>
        </section>
      )}

      {/* Reviews: real 4–5 star reviews when there are any, otherwise curated quotes */}
      <section className="py-10">
        <div className="reveal flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-display text-2xl font-bold md:text-3xl">{t("reviewsTitle")}</h2>
          {hasRating && <p className="text-sm text-muted"><span className="text-gold" aria-hidden="true">★ </span>{t("rating", { avg: reviews.average.toLocaleString(locale), count: reviews.count })}</p>}
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {reviews.featured.length >= 3
            ? reviews.featured.map((r, i) => (
                <figure key={i} className="reveal card card-lift p-6" style={delay(i)}>
                  <div className="text-gold" role="img" aria-label={`${r.rating}/5`}>{"★".repeat(r.rating)}<span className="text-line">{"★".repeat(5 - r.rating)}</span></div>
                  <blockquote className="mt-3 text-sm leading-relaxed">“{r.comment}”</blockquote>
                  <figcaption className="mt-4 text-xs text-muted">— {r.name} · {t("reviewOn", { service: locale === "en" ? r.serviceEn : r.serviceVi })}</figcaption>
                </figure>
              ))
            : STATIC_REVIEWS.map((k, i) => (
                <figure key={k} className="reveal card card-lift p-6" style={delay(i)}>
                  <div className="text-gold" role="img" aria-label={t("fiveStars")}>★★★★★</div>
                  <blockquote className="mt-3 text-sm leading-relaxed">“{t(`reviews.${k}.text`)}”</blockquote>
                  <figcaption className="mt-4 text-xs text-muted">— {t(`reviews.${k}.name`)}</figcaption>
                </figure>
              ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="py-10">
        <h2 className="reveal font-display text-2xl font-bold md:text-3xl">{t("faqTitle")}</h2>
        <div className="mt-6 grid gap-3">
          {faq.map((f, i) => (
            <details key={i} className="reveal faq card group p-0" style={delay(i)}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-medium">
                {f.q}
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-jade-soft text-jade transition-transform duration-300 ease-soft group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <div className="faq-body"><p className="px-5 pb-5 text-sm leading-relaxed text-muted">{f.a}</p></div>
            </details>
          ))}
        </div>
      </section>

      {/* Hours & address */}
      <section className="py-6">
        <h2 className="reveal font-display text-2xl font-bold md:text-3xl">{t("infoTitle")}</h2>
        <div className="reveal card mt-5 grid gap-6 p-6 md:grid-cols-3">
          <div>
            <div className="mb-2 text-sm text-muted">{t("infoTitle")}</div>
            <OpeningHours groups={groups} locale={locale} className="text-sm" />
          </div>
          <div><div className="text-sm text-muted">{c("address")}</div><address className="font-medium not-italic">{settings.address}</address><div className="text-sm text-muted">{t("parking")}</div></div>
          <div><div className="text-sm text-muted">{c("hotline")}</div><a href={tel} className="font-medium text-jade">{settings.hotline}</a></div>
        </div>
      </section>
    </div>
  );
}
