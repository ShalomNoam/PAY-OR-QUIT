"use client";
import type { Key } from "@/i18n";
import { LangButton, LLink, useLang } from "./lang";
import { CountUp } from "./motion";
import { Slides } from "./slides";
import { TOPIC_BG } from "./stage";
import { TOPICS } from "@/lib/types";

/** The parts of the project. A row without `href` has no page yet and shows as plain text. */
const ROWS: { title: Key; href?: string }[] = [
  { title: "intro.problem", href: "/problem" },
  { title: "intro.video", href: "/video" },
  { title: "intro.demo", href: "/demo" },
  { title: "intro.prd", href: "/prd" },
  { title: "intro.about", href: "/about" },
];

const Circle = ({ down, off }: { down?: boolean; off?: boolean }) => (
  <span aria-hidden="true" className={`grid size-12 shrink-0 place-items-center rounded-full border border-ink/40 transition-colors group-hover:border-ink group-hover:bg-ink group-hover:text-canvas sm:size-14 ${off ? "opacity-30" : ""}`}>
    <svg viewBox="0 0 24 24" className={`size-5 ${down ? "" : "flip"}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{down ? <path d="M12 4v15m-6-6 6 6 6-6" /> : <path d="M4 12h15m-6-6 6 6-6 6" />}</svg>
  </span>
);

export function Intro({ games, reviews, leaving }: { games: number; reviews: number; leaving: number }) {
  const { t, num } = useLang();
  return (
    <div className="wrap">
      <div className="flex h-16 items-center justify-end"><LangButton className="border border-ink/20" /></div>
      <header className="pb-10">
        <Slides />
        <h1 dir="ltr" className="display mt-10 text-center text-[clamp(3.6rem,15vw,10.5rem)] !leading-[0.9] sm:mt-14">Pay <span className="text-muted">or</span> Quit</h1>
        {/* The four topic colors, in the order they appear in the demo. */}
        <div aria-hidden="true" className="draw-in mt-8 flex h-0.5">{TOPICS.map((k) => <span key={k} className={`flex-1 ${TOPIC_BG[k]}`} />)}</div>
        <div data-reveal className="mt-6 flex items-end justify-between gap-6">
          <div className="max-w-xl text-lg leading-relaxed sm:text-xl">
            <p>{t("intro.lead")}</p>
            {/* The facts sentence, with each number counting up. */}
            <p className="mt-2 text-muted">{t("intro.facts", { g: "§g§", r: "§r§", l: "§l§" }).split(/§(\w)§/).map((part, i) => (i % 2 ? <CountUp key={i} to={{ g: games, r: reviews, l: leaving }[part as "g" | "r" | "l"]} format={num} /> : part))}</p>
          </div>
          <a href="#links" aria-label={t("intro.down")} className="group"><Circle down /></a>
        </div>
      </header>
      <nav id="links" aria-label={t("intro.nav")} className="scroll-mt-10 pb-24 pt-6">
        <ul className="border-t border-line">
          {ROWS.map((r, i) => {
            const inner = <><span className="display min-w-0 flex-1 text-[clamp(2rem,7vw,4.25rem)] !leading-none">{t(r.title)}</span><Circle off={!r.href} /></>;
            const row = "-mx-3 flex items-center gap-5 rounded-2xl px-3 py-5 sm:-mx-5 sm:px-5 sm:py-6";
            return (
              <li key={r.title} data-reveal style={{ "--d": i } as React.CSSProperties} className="border-b border-line">
                {r.href ? <LLink href={r.href} className={`group transition-colors hover:bg-lavender ${row}`}>{inner}</LLink> : <div className={`text-muted ${row}`}>{inner}</div>}
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
