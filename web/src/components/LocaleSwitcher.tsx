"use client";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";

export default function LocaleSwitcher({ className = "" }: { className?: string }) {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const sp = useSearchParams();
  const go = (l: "vi" | "en") => {
    const q = sp.toString();
    router.replace((q ? `${pathname}?${q}` : pathname) as never, { locale: l });
  };
  return (
    <div className={`inline-flex rounded-full border border-line p-0.5 text-xs font-semibold ${className}`} role="group" aria-label="Language">
      {(["vi", "en"] as const).map((l) => (
        <button key={l} type="button" onClick={() => go(l)} className={`rounded-full px-2.5 py-1 uppercase ${locale === l ? "bg-jade text-white" : "text-muted hover:text-ink"}`} aria-pressed={locale === l}>
          {l}
        </button>
      ))}
    </div>
  );
}
