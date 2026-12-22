"use client";
import { useCallback, useMemo, useRef, useState } from "react";
import { perHundred, rankTopics, shareOf, sortCards, leaveRate } from "@/lib/aggregate";
import { groupBy, type Box, type Scene } from "@/lib/dots";
import { TOPICS, topicOf, type Complaint, type LibraryCard, type Topic } from "@/lib/types";
import type { Voice } from "@/lib/voices";
import { useFeatures } from "./features";
import { Search } from "./search";
import { LLink, useLang } from "./lang";
import { GameIcon } from "./ui";
import { SideLabel, Stage, TOPIC_BG, TOPIC_TEXT, toneOf } from "./stage";
import { Story } from "./story";

const TOP = 5;
const H = "text-[clamp(1.9rem,7.6vw,2.5rem)] !leading-[1.08] lg:text-[clamp(2.4rem,3.6vw,3.4rem)]";
const B = "mt-3 max-w-md text-[17px] text-muted lg:mt-5 lg:text-xl";
const FILTERS = ["all", "zynga", "competitor"] as const;
const SORTS = ["rate", "name"] as const;

/** `reasons` holds one entry per dot, for each game in the order of `cards`. */
export function Home({ cards, reasons, example }: { cards: LibraryCard[]; reasons: (Complaint | null)[][]; example: { dot: number; text: string; game: string } }) {
  const { t, lang, num, pct, cname } = useLang();
  const { analyze } = useFeatures();
  const [sort, setSort] = useState<(typeof SORTS)[number]>("rate");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const texts = useRef(new Map<string, Promise<Voice[]>>());
  const dots = useMemo(() => reasons.flatMap((list, g) => list.map((reason, k) => ({ g, k, reason }))), [reasons]);
  const tones = useMemo(() => dots.map((d) => toneOf(d.reason)), [dots]);

  const d = useMemo(() => {
    const clear = dots.flatMap((x, i) => (x.reason ? [i] : []));
    const by = [...groupBy(clear, (i) => dots[i].reason!)].sort((a, b) => b[1].length - a[1].length);
    const rest = by.slice(TOP).flatMap(([, m]) => m).sort((a, b) => tones[a].localeCompare(tones[b]));
    const groups = [...by.slice(0, TOP).map(([id, members]) => ({ id: id as string, members })), ...(rest.length ? [{ id: "rest", members: rest }] : [])];
    const one: Scene = { kind: "one", member: example.dot }, bars: Scene = { kind: "bars", groups };
    const topics = TOPICS.map((id) => ({ id: id as string, members: clear.filter((i) => tones[i] === id) })).sort((a, b) => b.members.length - a.members.length);
    // The same topics for both groups of games. The first row is empty and carries the two titles.
    const inGroup = (g: string, members: number[]) => members.filter((i) => cards[dots[i].g].game.group === g);
    // The two groups have different numbers of games, so each shows 100 dots: one dot is 1% of its players who gave a reason.
    const side = (g: string) => {
      const lists = topics.map((r) => inGroup(g, r.members));
      const counts = lists.map((l) => l.length), all = counts.reduce((a, b) => a + b, 0);
      const hundred = perHundred(counts);
      const shares = Object.fromEntries(topics.map((r, i) => [r.id, shareOf(counts[i], all)])) as Record<Topic, number>;
      const rows = [{ id: "title", members: [] as number[] }, ...topics.map((r, i) => ({ id: r.id, members: lists[i].slice(0, hundred[i]) }))];
      return { rows, counts: [0, ...counts], shares: [0, ...topics.map((r) => shares[r.id as Topic])], rank: rankTopics(shares) };
    };
    const z = side("zynga"), c = side("competitor");
    const versus: Scene = { kind: "versus", a: z.rows, b: c.rows };
    return { versus, z, c, one, bars, groups, topics, restKinds: Math.max(0, by.length - TOP), four: { kind: "bars", groups: topics } as Scene, none: dots.length - clear.length };
  }, [dots, tones, cards, example.dot]);
  const shown = sortCards(cards.filter((c) => filter === "all" || c.game.group === filter), sort);
  const list = (xs: string[]) => new Intl.ListFormat(lang, { type: "conjunction" }).format(xs);
  const lead = ({ order, lead }: ReturnType<typeof rankTopics>) =>
    lead.length > 1 ? t("view.close", { x: list(lead.map((x) => t(`topic.${x}`))) }) : order.length > 1 ? t("view.firstTwo", { x: t(`topic.${order[0]}`), y: t(`topic.${order[1]}`) }) : "";

  const read = useCallback(async (i: number) => {
    const { g, k } = dots[i], { game } = cards[g];
    const load = () => fetch(`/api/voices?game=${game.id}`).then(async (r) => (r.ok ? ((await r.json()).voices as Voice[]) : []));
    if (!texts.current.has(game.id)) texts.current.set(game.id, load().catch(() => (texts.current.delete(game.id), [])));
    const voice = (await texts.current.get(game.id)!)[k];
    return voice ? { voice, game: game.name } : null;
  }, [dots, cards]);
  const games = (g: string) => num(cards.filter((c) => c.game.group === g).length);
  const isTopic = (id: string): id is Topic => (TOPICS as readonly string[]).includes(id);
  const name = (id: string) => (id === "rest" ? t("view.rest", { n: num(d.restKinds) }) : isTopic(id) ? t(`topic.${id}`) : cname(id as Complaint));
  const sideLabel = (b: Box) => {
    const i = d.z.rows.findIndex((g) => g.id === b.id), onRight = b.x > 0;
    if (b.id === "title") return <p className={`flex font-semibold sm:text-lg ${onRight ? "justify-start" : "justify-end"}`} dir="ltr"><span dir="auto">{t(onRight === (lang === "he") ? "filter.zynga" : "filter.competitor")}</span></p>;
    return <SideLabel b={b} name={name(b.id)} counts={[d.z.counts[i], d.c.counts[i]]} shares={[d.z.shares[i], d.c.shares[i]]} />;
  };
  const label = (b: Box) => {
    if (b.id === "one") return <blockquote><p lang="en" dir="ltr" className="text-start text-2xl font-semibold leading-snug sm:text-3xl">“{example.text}”</p><footer dir="ltr" className="mt-3 text-start text-muted">{example.game}</footer></blockquote>;
    const g = [...d.groups, ...d.topics].find((x) => x.id === b.id);
    return <p className="flex gap-2 text-[15px] font-semibold"><span>{name(b.id)}</span><span className="num font-normal text-muted">{num(g?.members.length ?? 0)}</span></p>;
  };

  return (
    <>
      <Story
        slow
        steps={[
          { id: "one", text: <><h1 className={H}>{t("view.title")}</h1><p className={B}>{t("view.one")}</p></> },
          { id: "all", text: <><h2 className={H}>{t("view.all", { n: num(dots.length) })}</h2><p className={B}>{t("view.allSub")} {t("view.sideSub", { n: num(d.none) })}</p>{d.restKinds > 0 && <p className="mt-2 max-w-md text-sm text-muted lg:mt-3 lg:text-[15px]">{t("view.restNote")}</p>}</> },
          { id: "color", text: <><h2 className={H}>{t("view.four")}</h2><dl className="mt-3 space-y-1.5 text-[15px] lg:mt-6 lg:space-y-4 lg:text-lg">{d.topics.map(({ id }) => isTopic(id) && <div key={id} className="lg:max-w-md"><dt className={`inline font-semibold ${TOPIC_TEXT[id]}`}>{t(`topic.${id}`)}:</dt> <dd className="inline text-muted">{t(`topic.${id}.sub`)}</dd></div>)}</dl></> },
          { id: "versus", text: <><h2 className={H}>{t("view.versus")}</h2><dl className="mt-3 space-y-2 text-[17px] lg:mt-5 lg:space-y-4 lg:text-xl">{([["zynga", d.z.rank], ["competitor", d.c.rank]] as const).map(([g, r]) => r.order.length > 1 && <div key={g}><dt className="text-muted">{t(`view.${g}`, { n: games(g) })}</dt><dd className="font-semibold">{lead(r)}</dd></div>)}</dl><p className="mt-3 text-sm text-muted lg:mt-5 lg:text-[15px]">{t("view.perDot")}</p></> },
        ]}
        end={t("view.games")}
        stage={(step) => <Stage count={dots.length} scene={[d.one, d.bars, d.four, d.versus][step]} tone={tones} read={read} label={step === 3 ? ([["zynga", d.z], ["competitor", d.c]] as const).map(([g, s]) => `${t(`filter.${g}`)}: ${d.topics.map((x, i) => `${name(x.id)} ${pct(s.shares[i + 1])}`).join(", ")}`).join(". ") : step ? (step === 1 ? d.groups : d.topics).map((g) => `${name(g.id)}: ${num(g.members.length)}`).join(". ") : t("view.one")} box={step === 3 ? sideLabel : label} />}
      />
      <div className="wrap pb-10">
      <section className="pt-12" aria-labelledby="games">
        <h2 data-reveal id="games" className="text-2xl sm:text-3xl">{t("view.games")}</h2>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <div role="group" aria-label={t("filter.label")} className="flex flex-wrap gap-2">
          {FILTERS.map((f) => <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className="min-h-11 rounded-full border border-ink/35 px-4 text-sm font-semibold aria-pressed:bg-ink aria-pressed:text-canvas">{t(f === "all" ? "view.filterAll" : `filter.${f}`)} <span className="num font-normal">{num(cards.filter((c) => f === "all" || c.game.group === f).length)}</span></button>)}
        </div>
          <div role="group" aria-label={t("sort.label")} className="flex flex-wrap items-center gap-2 sm:ms-auto">
            <span className="text-sm text-muted" aria-hidden="true">{t("sort.label")}</span>
            {SORTS.map((k) => <button key={k} type="button" aria-pressed={sort === k} onClick={() => setSort(k)} className="min-h-11 rounded-full px-3 text-sm font-semibold text-muted underline-offset-4 aria-pressed:text-ink aria-pressed:underline">{t(`sort.${k}`)}</button>)}
          </div>
        </div>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((c, i) => (
            <li key={c.game.id} data-reveal style={{ "--d": i % 6 } as React.CSSProperties}>
              <LLink href={`/game/${c.game.id}`} className="flex h-full items-center gap-4 rounded-2xl bg-white p-4 transition-[background-color,translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-blush hover:shadow-[0_14px_30px_-18px_rgb(169_133_255/0.6)]">
                <GameIcon game={c.game} size={56} />
                <span className="min-w-0">
                  <span className="line-clamp-2 font-semibold leading-tight"><bdi>{c.game.name}</bdi></span>
                  <span className="mt-1.5 flex items-center gap-2 text-[15px] text-muted">{c.top && <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${TOPIC_BG[topicOf(c.top)]}`} />}{c.top ? cname(c.top) : t("library.noReason")}</span>
                  <span className="mt-1 block text-sm text-muted"><span className="num font-semibold text-ink">{pct(leaveRate(c))}</span> {t("library.rate")}</span>
                </span>
              </LLink>
            </li>
          ))}
        </ul>
      </section>

      {analyze && <section className="mt-14" aria-labelledby="other">
        <h2 data-reveal id="other" className="mb-5 text-xl sm:text-2xl">{t("view.other")}</h2>
        <Search cards={cards} />
      </section>}
      </div>
    </>
  );
}
