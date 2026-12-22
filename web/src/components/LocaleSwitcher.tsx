"use client";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";

export default function LocaleSwitcher({ className = "" }: { className?: string }) {
  const locale = useLocale();
  const c = useTranslations("common");
  const pathname = usePathname();
  const router = useRouter();
  const sp = useSearchParams();
  const go = (l: "vi" | "en") => {
    if (l === locale) return;
    const q = sp.toString();
    router.replace((q ? `${pathname}?${q}` : pathname) as never, { locale: l });
  };
  return (
    <div className={`inline-flex rounded-full border border-line p-0.5 text-xs font-semibold ${className}`} role="group" aria-label={c("language")}>
      {(["vi", "en"] as const).map((l) => (
        <button key={l} type="button" lang={l} onClick={() => go(l)} aria-pressed={locale === l}
          aria-label={l === "vi" ? "Tiếng Việt" : "English"}
          className={`inline-flex min-h-10 min-w-10 items-center justify-center rounded-full px-2.5 uppercase focus:outline-none focus-visible:ring-2 focus-visible:ring-jade/50 ${locale === l ? "bg-jade text-white" : "text-muted hover:text-ink"}`}>
          {l}
        </button>
      ))}
    </div>
  );
}
