"use client";
// One client island for the site's motion:
//  - reveals `.reveal` elements as they scroll into view (a single IntersectionObserver),
//  - shows a thin progress bar from an internal link click until the new route renders.
import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export default function MotionRuntime() {
  const pathname = usePathname();
  const search = useSearchParams();
  const [progress, setProgress] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  // Scroll reveal, rescanned after every navigation. Content is visible until this runs:
  // whatever is already on screen is marked visible first, and only then does
  // html.motion-ready hide the rest, so nothing flashes or stays hidden if JS is slow.
  useEffect(() => {
    let io: IntersectionObserver | null = null;
    let cancelled = false;
    // Wait until streamed page segments have hydrated before touching their classes,
    // otherwise React reports a className mismatch.
    const start = () => {
      if (cancelled) return;
      const root = document.documentElement;
      const els = Array.from(document.querySelectorAll<HTMLElement>(".reveal:not(.is-visible)"));
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce || !("IntersectionObserver" in window)) {
        els.forEach((el) => el.classList.add("is-visible"));
        return;
      }
      const vh = window.innerHeight;
      for (const el of els) {
        const r = el.getBoundingClientRect();
        if (r.top < vh && r.bottom > 0) el.classList.add("is-visible", "no-anim");
      }
      root.classList.add("motion-ready");
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            e.target.classList.add("is-visible");
            io?.unobserve(e.target);
          }
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
      );
      els.filter((el) => !el.classList.contains("is-visible")).forEach((el) => io!.observe(el));
    };
    const idle = () => ("requestIdleCallback" in window ? requestIdleCallback(start, { timeout: 600 }) : setTimeout(start, 50));
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("load", idle);
      io?.disconnect();
    };
  }, [pathname]);

  // Header gets a shadow once the page scrolls (CSS: html[data-scrolled] .site-header).
  useEffect(() => {
    const root = document.documentElement;
    const onScroll = () => root.toggleAttribute("data-scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Route change finished: complete and hide the bar.
  useEffect(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setProgress((p) => (p === null ? null : 100));
    const t = setTimeout(() => setProgress(null), 250);
    return () => clearTimeout(t);
  }, [pathname, search]);

  // Internal link clicked: start the bar and creep toward 90%.
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return; // same page / hash link
      setProgress(12);
      if (timer.current) clearInterval(timer.current);
      timer.current = setInterval(() => setProgress((p) => (p === null || p >= 90 ? p : p + (90 - p) * 0.12)), 180);
    }
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  if (progress === null) return null;
  return (
    <div
      className="nav-progress"
      style={{ width: "100%", transform: `scaleX(${progress / 100})`, transition: "transform .2s ease-out, opacity .25s", opacity: progress >= 100 ? 0 : 1 }}
      role="progressbar"
      aria-hidden="true"
    />
  );
}
