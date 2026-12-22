"use client";
import { Suspense, useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import LocaleSwitcher from "./LocaleSwitcher";

/** Hamburger menu for small screens: nav links, language switch and the booking CTA. */
export default function MobileMenu() {
  const t = useTranslations("nav");
  const c = useTranslations("common");
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Close whenever the route changes.
  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); buttonRef.current?.focus(); } };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const links = [
    { href: "/", label: t("home") },
    { href: "/services", label: t("services") },
    { href: "/booking/lookup", label: t("lookup") },
  ] as const;

  return (
    <div className="md:hidden">
      <button ref={buttonRef} type="button" aria-expanded={open} aria-controls={id} aria-label={open ? t("closeMenu") : t("openMenu")}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink hover:border-jade focus:outline-none focus-visible:ring-2 focus-visible:ring-jade/50">
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      {open && (
        <nav id={id} aria-label={t("mainMenu")} className="absolute inset-x-0 top-full border-b border-line bg-paper shadow-lg">
          <ul className="mx-auto grid max-w-6xl gap-1 px-4 py-3 text-base font-medium">
            {links.map((l) => {
              const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
              return (
                <li key={l.href}>
                  <Link href={l.href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 items-center rounded-xl px-3 hover:bg-jade-soft ${active ? "text-jade" : ""}`}>{l.label}</Link>
                </li>
              );
            })}
            <li className="mt-2 flex items-center justify-between gap-3 border-t border-line px-3 pt-3">
              <span className="text-sm text-muted">{c("language")}</span>
              <Suspense><LocaleSwitcher /></Suspense>
            </li>
            <li className="mt-2 px-3 pb-1">
              <Link href="/booking" onClick={() => setOpen(false)} className="btn-primary w-full">{c("bookNow")}</Link>
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}
