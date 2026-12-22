"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The scroll progress bar, and showing every [data-reveal] element as it scrolls into view. */
export function ScrollFx() {
  const bar = useRef<HTMLDivElement>(null);
  const path = usePathname();

  useEffect(() => {
    let frame = 0;
    const draw = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.current?.style.setProperty("--p", String(max > 0 ? Math.min(1, scrollY / max) : 0));
    };
    const onScroll = () => { frame ||= requestAnimationFrame(draw); };
    draw();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => { removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); cancelAnimationFrame(frame); };
  }, [path]);

  useEffect(() => {
    const show = (el: Element) => el.setAttribute("data-shown", "");
    if (calm()) {
      document.querySelectorAll("[data-reveal]").forEach(show);
      return;
    }
    const seen = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { show(e.target); seen.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    const watch = (root: ParentNode) => root.querySelectorAll("[data-reveal]:not([data-shown])").forEach((el) => seen.observe(el));
    // New parts (another filter, an opened card) are watched too.
    const added = new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach((n) => { if (n instanceof Element) { if (n.matches("[data-reveal]")) seen.observe(n); watch(n); } })));
    watch(document);
    document.documentElement.classList.add("fx");
    added.observe(document.body, { childList: true, subtree: true });
    return () => { seen.disconnect(); added.disconnect(); };
  }, [path]);

  return <div ref={bar} aria-hidden="true" className="scroll-bar" />;
}

/** A number that counts up once when it first comes into view. Without motion it is simply shown. */
export function CountUp({ to, format }: { to: number; format: (n: number) => string }) {
  const el = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(to);
  useEffect(() => {
    if (calm() || !el.current) return;
    let frame = 0;
    let done = 0;
    // The number drops to 0 only once the browser reports on it, so wherever this cannot run the real number stays.
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) { setN(0); return; }
      seen.disconnect();
      setN(0);
      // The browser pauses animation frames in a hidden tab; this makes sure the real number always shows.
      done = window.setTimeout(() => { cancelAnimationFrame(frame); setN(to); }, 1600);
      const start = performance.now();
      const step = (now: number) => {
        const k = Math.min(1, (now - start) / 1400);
        setN(Math.round(to * (1 - (1 - k) ** 3)));
        if (k < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    });
    seen.observe(el.current);
    return () => { seen.disconnect(); cancelAnimationFrame(frame); clearTimeout(done); };
  }, [to]);
  return <span ref={el} className="num">{format(n)}</span>;
}
