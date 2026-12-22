import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { verifyReviewToken } from "@/lib/review";
import { formatDateLong } from "@/lib/time";
import ReviewForm from "@/components/ReviewForm";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("reviewTitle"), robots: { index: false, follow: false } };
}

export default async function ReviewPage({ params, searchParams }: { params: Promise<{ locale: string; code: string }>; searchParams: Promise<{ t?: string }> }) {
  const { locale, code } = await params;
  setRequestLocale(locale);
  const { t: token } = await searchParams;
  const t = await getTranslations("review");
  const upper = code.toUpperCase();
  const valid = await verifyReviewToken(upper, token);
  const booking = valid ? await prisma.booking.findUnique({ where: { code: upper }, include: { service: true, staff: true, review: true } }) : null;

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <h1 className="font-display text-3xl font-bold">{t("title")}</h1>
      {!booking || booking.status !== "COMPLETED" ? (
        <p className="mt-4 rounded-xl bg-jade-soft px-4 py-3 text-sm">{t("invalid")}</p>
      ) : (
        <>
          <p className="mt-2 text-muted">
            {locale === "en" ? booking.service.nameEn : booking.service.nameVi} · {formatDateLong(booking.date, locale)}
            {booking.staff ? ` · ${booking.staff.name}` : ""}
          </p>
          {booking.review ? (
            <p className="card mt-6 p-5 text-sm">{t("thanks")}</p>
          ) : (
            <ReviewForm code={upper} token={token!} />
          )}
        </>
      )}
    </div>
  );
}
