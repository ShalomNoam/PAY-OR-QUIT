"use client";
import { PROBLEM } from "@/lib/pages";
import { TOPICS } from "@/lib/types";
import { LLink, useLang } from "./lang";
import { TOPIC_BG } from "./stage";
import { TopBar } from "./top-bar";

/** Why the project exists, in three short points, one real review and the answer. */
export function Problem({ quote, game, games, reviews, leaving }: { quote: string; game: string; games: number; reviews: number; leaving: number }) {
  const { lang, num, t } = useLang();
  const s = PROBLEM;
  return (
    <div className="wrap pb-24">
      <TopBar />
      <article className="mx-auto max-w-4xl">
        <h1 className="mt-14 text-[15px] !font-semibold uppercase !tracking-[0.18em] text-muted sm:mt-20">{s.title[lang]}</h1>
        <p className="mt-4 text-[clamp(2.4rem,6.5vw,4.75rem)] font-bold !leading-[1.02] tracking-tight">{s.lead[lang]}</p>
        <div aria-hidden="true" className="draw-in mt-10 flex h-0.5">{TOPICS.map((k) => <span key={k} className={`flex-1 ${TOPIC_BG[k]}`} />)}</div>

        <ol className="mt-4">
          {s.points.map((p, i) => (
            <li key={p.name.en} data-reveal style={{ "--d": i } as React.CSSProperties} className="grid gap-x-10 gap-y-2 border-b border-line py-8 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:py-10">
              <h2 className="flex items-baseline gap-3 text-2xl sm:text-3xl"><span className="num text-base text-muted">0{i + 1}</span>{p.name[lang]}</h2>
              <p className="text-[17px] leading-relaxed text-muted sm:text-lg">{p.text[lang]}</p>
            </li>
          ))}
        </ol>

        <figure data-reveal className="mt-14 rounded-[28px] border-s-4 border-ads bg-white p-6 sm:p-10">
          <blockquote lang="en" dir="ltr" className="text-start text-2xl font-semibold leading-snug sm:text-[2rem]">“{quote}”</blockquote>
          <figcaption className="mt-4 text-sm text-muted"><bdi>{game}</bdi> · {s.quoteNote[lang]}</figcaption>
        </figure>

        <section data-reveal className="mt-16" aria-labelledby="answer">
          <h2 id="answer" className="text-3xl sm:text-4xl">{s.answerTitle[lang]}</h2>
          <p className="mt-4 max-w-3xl text-[17px] leading-relaxed sm:text-xl">{s.answer[lang]}</p>
          <p className="mt-3 text-muted">{s.facts[lang].replace("{g}", num(games)).replace("{r}", num(reviews)).replace("{l}", num(leaving))}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <LLink href="/demo" className="pill bg-ink font-semibold text-canvas">{t("intro.demo")}<span className="flip" aria-hidden="true">→</span></LLink>
            <LLink href="/video" className="pill border border-ink/35 font-semibold">{t("intro.video")}</LLink>
          </div>
        </section>
      </article>
    </div>
  );
}
