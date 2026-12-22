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

  // Scroll reveal. Content is visible until this runs: elements already on screen are
  // marked visible first, and only then does html.motion-ready hide the rest. A
  // MutationObserver picks up .reveal elements that arrive later (streamed segments,
  // client navigations), so nothing can stay hidden. Work is deferred to idle time so
  // streamed segments hydrate before their classes are touched.
  useEffect(() => {
    const root = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    let cancelled = false;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("is-visible");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    const idle = (fn: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(fn, { timeout: 400 }) : setTimeout(fn, 50));
    const track = (scope: Document | HTMLElement) => {
      const vh = window.innerHeight;
      const found = scope instanceof HTMLElement && scope.matches(".reveal") ? [scope] : [];
      found.push(...Array.from(scope.querySelectorAll<HTMLElement>(".reveal")));
      for (const el of found) {
        if (el.classList.contains("is-visible") || el.dataset.revealTracked) continue;
        el.dataset.revealTracked = "1";
        const r = el.getBoundingClientRect();
        if (r.top < vh && r.bottom > 0) el.classList.add("is-visible", "no-anim");
        else io.observe(el);
      }
    };
    let pending: HTMLElement[] = [];
    let scheduled = false;
    const mo = new MutationObserver((records) => {
      for (const r of records) r.addedNodes.forEach((n) => n instanceof HTMLElement && pending.push(n));
      if (scheduled || pending.length === 0) return;
      scheduled = true;
      idle(() => {
        scheduled = false;
        if (cancelled) return;
        const nodes = pending;
        pending = [];
        nodes.forEach((n) => n.isConnected && track(n));
      });
    });
    const start = () => {
      if (cancelled) return;
      track(document);
      root.classList.add("motion-ready");
      mo.observe(document.body, { childList: true, subtree: true });
    };
    if (document.readyState === "complete") idle(start);
    else window.addEventListener("load", () => idle(start), { once: true });
    return () => {
      cancelled = true;
      mo.disconnect();
      io.disconnect();
    };
  }, []);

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
