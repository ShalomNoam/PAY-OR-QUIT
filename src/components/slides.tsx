"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import type { Key } from "@/i18n";
import { useLang } from "./lang";

/** Screenshots of the demo, one set per language, in public/slides. */
const SLIDES = ["players", "topics", "versus", "game", "plan"] as const;
const EVERY = 4500;

export function Slides() {
  const { t, lang } = useLang();
  const [at, setAt] = useState(0);
  const [hold, setHold] = useState(false);
  useEffect(() => {
    // No movement for people who ask for less of it: the dots still change the slide.
    if (hold || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setTimeout(() => setAt((i) => (i + 1) % SLIDES.length), EVERY);
    return () => clearTimeout(id);
  }, [at, hold]);
  return (
    <section aria-roledescription="carousel" aria-label={t("slides.label")} onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)} className="card overflow-hidden !p-0">
      {/* The screenshots are already small webp files at the right size, so they skip the image optimizer and show at once. */}
      <div className="relative aspect-[4/3] w-full bg-canvas sm:aspect-[16/10] sm:max-h-[64svh]">
        {SLIDES.map((s, i) => (
          <Image key={`${s}-${lang}`} src={`/slides/${s}-${lang}.webp`} alt={t(`slides.${s}` as Key)} fill unoptimized priority={i === 0} loading={i === 0 ? undefined : "eager"} aria-hidden={i !== at} className={`object-cover object-top transition-opacity duration-700 ${i === at ? "opacity-100" : "opacity-0"}`} />
        ))}
      </div>
      <div className="flex items-center justify-between gap-4 border-t border-line px-4 py-3 sm:px-6 sm:py-4">
        <p aria-live="polite" className="text-[15px] font-semibold leading-snug sm:text-lg">{t(`slides.${SLIDES[at]}` as Key)}</p>
        <div className="flex shrink-0">
          {SLIDES.map((s, i) => (
            <button key={s} type="button" onClick={() => setAt(i)} aria-label={t("slides.go", { n: i + 1, m: SLIDES.length })} aria-current={i === at} className="grid size-8 place-items-center">
              <span className={`block h-2.5 rounded-full transition-all ${i === at ? "w-6 bg-ads" : "w-2.5 bg-ink/25"}`} />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
