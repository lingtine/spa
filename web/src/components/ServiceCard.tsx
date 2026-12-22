import type { Service } from "@prisma/client";
import { Link } from "@/i18n/navigation";
import { formatVND } from "@/lib/time";
import { getTranslations } from "next-intl/server";

export default async function ServiceCard({ s, locale }: { s: Service; locale: string }) {
  const c = await getTranslations("common");
  const name = locale === "en" ? s.nameEn : s.nameVi;
  const desc = locale === "en" ? s.descEn : s.descVi;
  return (
    <article className="card flex flex-col gap-3 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold leading-snug">{name}</h3>
          <div className="mt-1 text-xs text-muted">{c("minutes", { n: s.durationMin })}</div>
        </div>
        <div className="tabular shrink-0 text-right text-lg font-bold text-jade">{formatVND(s.price)}</div>
      </div>
      <p className="line-clamp-2 text-sm text-muted">{desc}</p>
      <div className="mt-auto flex gap-2 pt-1">
        <Link href={`/services/${s.slug}`} className="btn-ghost min-h-10 px-3 py-1.5 text-xs" aria-label={`${c("details")}: ${name}`}>{c("details")}</Link>
        <Link href={`/booking?service=${s.slug}`} className="btn-primary min-h-10 px-3 py-1.5 text-xs" aria-label={`${c("bookNow")}: ${name}`}>{c("bookNow")}</Link>
      </div>
    </article>
  );
}
