import type { Service } from "@prisma/client";
import { Link } from "@/i18n/navigation";
import { formatVND } from "@/lib/time";
import { getTranslations } from "next-intl/server";
import ServiceMedia from "./ServiceMedia";

export default async function ServiceCard({ s, locale, priority = false }: { s: Service; locale: string; priority?: boolean }) {
  const c = await getTranslations("common");
  const name = locale === "en" ? s.nameEn : s.nameVi;
  const desc = locale === "en" ? s.descEn : s.descVi;
  return (
    <article className="card card-lift group relative flex flex-col overflow-hidden">
      <div className="aspect-[4/3] overflow-hidden bg-jade-soft">
        <ServiceMedia s={s} alt={name} priority={priority} className="h-full w-full object-cover transition-transform duration-500 ease-soft group-hover:scale-[1.04]" />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold leading-snug">
              {/* Whole card is clickable through this stretched link; the booking button stays on top. */}
              <Link href={`/services/${s.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none" aria-label={`${c("details")}: ${name}`}>{name}</Link>
            </h3>
            <div className="mt-1 text-xs text-muted">{c("minutes", { n: s.durationMin })}</div>
          </div>
          <div className="tabular shrink-0 text-right text-lg font-bold text-jade">{formatVND(s.price)}</div>
        </div>
        <p className="line-clamp-2 text-sm text-muted">{desc}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <span className="text-xs font-medium text-jade transition-transform duration-300 ease-soft group-hover:translate-x-1">{c("details")} →</span>
          <Link href={`/booking?service=${s.slug}`} className="btn-primary relative z-10 min-h-10 px-4 py-1.5 text-xs" aria-label={`${c("bookNow")}: ${name}`}>{c("bookNow")}</Link>
        </div>
      </div>
    </article>
  );
}
