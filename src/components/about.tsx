"use client";
import { ABOUT } from "@/lib/pages";
import { LLink, useLang } from "./lang";
import { TopBar } from "./top-bar";

export function About() {
  const { lang, t } = useLang();
  const s = ABOUT;
  return (
    <div className="wrap pb-24">
      <TopBar />
      <article className="mx-auto max-w-4xl">
        <p className="mt-14 text-[15px] font-semibold uppercase tracking-[0.18em] text-muted sm:mt-20">{s.title[lang]}</p>
        <h1 className="mt-4 text-[clamp(3rem,9vw,6.5rem)] !leading-[0.95]">{s.name[lang]}</h1>
        <p className="mt-8 max-w-3xl text-xl leading-relaxed sm:text-2xl">{s.lead[lang]}</p>

        <section data-reveal className="mt-14 rounded-[28px] border-s-4 border-lavender bg-white p-6 sm:p-9" aria-labelledby="why">
          <h2 id="why" className="text-2xl sm:text-3xl">{s.whyTitle[lang]}</h2>
          <p className="mt-3 text-[17px] leading-relaxed sm:text-lg">{s.why[lang]}</p>
        </section>

        <section className="mt-16" aria-labelledby="journey">
          <h2 data-reveal id="journey" className="text-3xl sm:text-4xl">{s.journeyTitle[lang]}</h2>
          <ol className="mt-6 border-t border-line">
            {s.journey.map((j, i) => (
              <li key={j.name.en} data-reveal style={{ "--d": i } as React.CSSProperties} className="grid gap-x-10 gap-y-1 border-b border-line py-6 sm:grid-cols-[10rem_minmax(0,1fr)]">
                <p className="num text-sm text-muted sm:pt-1"><bdi dir="ltr">{j.when[lang]}</bdi></p>
                <div>
                  <h3 className="text-xl">{j.name[lang]}</h3>
                  <p className="mt-1.5 text-[17px] leading-relaxed text-muted">{j.text[lang]}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <p data-reveal className="mt-14 max-w-3xl text-xl leading-relaxed sm:text-2xl">{s.looking[lang]}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={s.linkedin} target="_blank" rel="noopener noreferrer" className="pill bg-ink font-semibold text-canvas">LinkedIn<span className="sr-only"> ({t("about.newTab")})</span></a>
          <LLink href="/demo" className="pill border border-ink/35 font-semibold">{t("intro.demo")}</LLink>
        </div>
      </article>
    </div>
  );
}
