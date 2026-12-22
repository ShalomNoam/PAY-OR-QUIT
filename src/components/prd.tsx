"use client";
import type { ReactNode } from "react";
import { PRD } from "@/lib/prd";
import type { Bi } from "@/lib/types";
import { LangButton, LLink, useLang } from "./lang";

const H2 = "mt-20 border-t border-line pt-10 text-[clamp(2rem,5vw,3.25rem)] !leading-[1.05]";
const H3 = "mt-14 text-2xl sm:text-3xl";
const H4 = "mt-9 text-lg !font-semibold !tracking-normal text-muted sm:text-xl";
const P = "mt-4 text-[17px] leading-relaxed sm:text-lg";

/** A list item that starts with a bold name. */
function Named({ items, ordered }: { items: { name: Bi; text: Bi }[]; ordered?: boolean }) {
  const { lang } = useLang();
  const L = ordered ? "ol" : "ul";
  return <L className={`mt-4 space-y-3 ps-6 text-[17px] leading-relaxed sm:text-lg ${ordered ? "list-decimal marker:text-muted" : "list-disc marker:text-muted"}`}>{items.map((x) => <li key={x.name.en}><strong className="font-semibold">{x.name[lang]}</strong>: {x.text[lang]}</li>)}</L>;
}
const Note = ({ children }: { children: ReactNode }) => <div data-reveal className="mt-6 rounded-3xl border-s-4 border-lavender bg-white p-5 text-[17px] leading-relaxed sm:p-6 sm:text-lg">{children}</div>;

export function Prd() {
  const { t, lang } = useLang();
  const s = (x: Bi) => x[lang];
  const { why, stage1: a, flow, stage2, stage3, stage4, stage5 } = PRD;
  return (
    <div className="wrap pb-24">
      <div className="flex h-16 items-center justify-between gap-4">
        <LLink href="/intro" className="pill border border-ink/20 text-sm"><span className="flip" aria-hidden="true">←</span><span dir="ltr">Pay or Quit</span></LLink>
        <LangButton className="border border-ink/20" />
      </div>
      <article className="mx-auto max-w-3xl">
        <h1 className="mt-14 text-[clamp(2.75rem,8vw,5.5rem)] !leading-[0.98] sm:mt-20">{s(PRD.title)}</h1>

        <h2 data-reveal className={H2}>{s(why.title)}</h2>
        <h3 data-reveal className={H3}>{s(why.sub)}</h3>
        <p className={P}>{s(why.intro)}</p>
        <Named items={why.options} ordered />
        <Note>{s(why.choice)}</Note>

        <h2 data-reveal className={H2}>{s(PRD.part1)}</h2>
        <h3 data-reveal className={H3}>{s(a.title)}</h3>
        <h4 className={H4}>{t("prd.what")}</h4>
        <p className={P}>{s(a.what)}</p>
        <h4 className={H4}>{t("prd.why")}</h4>
        <p className={P}>{s(a.whyIntro)}</p>
        <Named items={a.whyList} />
        <p className={P}>{s(a.goal)}</p>
        <h4 className={H4}>{t("prd.users")}</h4>
        <p className={P}>{s(a.usersIntro)}</p>
        <Named items={a.users} />
        <h4 className={H4}>{t("prd.assumptions")}</h4>
        <Note>
          <p>{s(a.assumptions)}</p>
          <p className="mt-4 font-semibold">{s(a.mvpIntro)}</p>
          <ul className="mt-2 list-disc space-y-1.5 ps-6 marker:text-muted">{a.mvp.map((x) => <li key={x.en}>{s(x)}</li>)}</ul>
          <p className="mt-4 text-muted">{s(a.later)}</p>
        </Note>
        <h4 className={H4}>{t("prd.metric")}</h4>
        <p className="mt-3 text-muted">{s(a.metricNote)}</p>
        <p className={P}>{s(a.metric)}</p>
      </article>

      <figure className="mx-auto mt-14 max-w-5xl rounded-[28px] bg-forest p-5 sm:p-8" aria-labelledby="flow">
        <p id="flow" className="text-sm font-semibold uppercase tracking-wider text-muted">{s(flow.title)}</p>
        <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {flow.steps.map((x, i) => (
            <li key={x.t.en} data-reveal style={{ "--d": i } as React.CSSProperties} className="rounded-3xl bg-white p-5">
              <p className="num text-sm font-semibold text-muted">{String(i + 1).padStart(2, "0")}</p>
              <p className="display mt-2 text-xl">{s(x.t)}</p>
              <p className="mt-1.5 leading-snug text-muted">{s(x.d)}</p>
            </li>
          ))}
        </ol>
        <figcaption className="mt-5 flex items-start gap-2 text-muted"><span aria-hidden="true">↻</span>{s(flow.loop)}</figcaption>
      </figure>

      <article className="mx-auto max-w-3xl">
        <h3 data-reveal className={H3}>{s(stage2.title)}</h3>
        <p className={P}>{s(stage2.base)}</p>
        <Named items={stage2.steps} ordered />

        <h3 data-reveal className={H3}>{s(stage3.title)}</h3>
        {stage3.groups.map((g) => (
          <section key={g.title.en}>
            {/* The letter is kept apart, so "A." reads the same in Hebrew. */}
            <h4 className={H4}><bdi dir="ltr">{s(g.title).split(" ")[0]}</bdi> {s(g.title).split(" ").slice(1).join(" ")}</h4>
            <ul data-reveal className="mt-3 divide-y divide-line border-y border-line">
              {g.items.map((r) => <li key={r.id} className="flex gap-4 py-3.5 text-[17px] leading-relaxed sm:text-lg"><span dir="ltr" className="num w-9 shrink-0 font-semibold text-muted">{r.id}</span><span>{s(r.text)}</span></li>)}
            </ul>
          </section>
        ))}
        <Note>{s(stage3.more)}</Note>

        <h3 data-reveal className={H3}>{s(stage4.title)}</h3>
        {stage4.cases.map((c) => <section key={c.t.en}><h4 className={H4}>{s(c.t)}</h4><p className="mt-2 text-[17px] leading-relaxed sm:text-lg">{s(c.d)}</p></section>)}

        <h3 data-reveal className={H3}>{s(stage5.title)}</h3>
        <ul className="mt-4 list-disc space-y-3 ps-6 text-[17px] leading-relaxed marker:text-muted sm:text-lg">{stage5.items.map((x) => <li key={x.t.en}><strong className="font-semibold">{s(x.t)}</strong> {s(x.d)}</li>)}</ul>

        <h2 data-reveal className={H2}>{s(PRD.part2)}</h2>
        {PRD.questions.map((g) => (
          <section key={g.to.en}>
            <h3 data-reveal className={H3}>{s(g.to)}</h3>
            <ul className="mt-5 space-y-3">
              {g.list.map((q) => (
                <li key={q.q.en} data-reveal className="rounded-3xl border-s-4 border-lavender bg-white p-5 sm:p-6">
                  <p className="text-lg font-semibold leading-snug">{s(q.q)}</p>
                  <p className="mt-2 leading-relaxed text-muted"><span className="font-semibold text-ink">{s(PRD.depends)}</span> {s(q.why)}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </article>
    </div>
  );
}
