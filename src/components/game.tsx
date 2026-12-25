"use client";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import type { Key } from "@/i18n";
import { shareOf, trendOf } from "@/lib/aggregate";
import { groupBy, type Box, type Scene } from "@/lib/dots";
import { topicOf, type Action, type Complaint, type Game, type Plan, type Quote, type Report, type Scan } from "@/lib/types";
import type { GameView, Mix } from "@/lib/game-view";
import type { Voice } from "@/lib/voices";
import { useFeatures } from "./features";
import { useLang } from "./lang";
import type { Prog } from "./progress";
import { postSse, RequestError } from "./sse-client";
import { GameIcon, Stars, Translation, TrendPill } from "./ui";
import { Legend, Stage, TOPIC_BG, TOPIC_TEXT, toneOf, type Tone } from "./stage";
import { Story } from "./story";

const SMALL_QUIT = 30;
export function GameReport({ game, report: r, voices, mix, check }: GameView & { check?: ReactNode }) {
  const { t, lang, num, pct, cname } = useLang();
  const top = r.top;
  const d = useMemo(() => {
    const clear = voices.flatMap((v, i) => (v.reason ? [i] : []));
    const by = [...groupBy(clear, (i) => voices[i].reason!)].sort((a, b) => Number(b[0] === top?.complaint) - Number(a[0] === top?.complaint) || b[1].length - a[1].length);
    const shown = by.length === 5 ? 5 : 4;
    const rest = by.slice(shown).flatMap(([, m]) => m).sort((a, b) => toneOf(voices[a].reason).localeCompare(toneOf(voices[b].reason)));
    const groups = [...by.slice(0, shown).map(([id, members]) => ({ id: id as string, members })), ...(rest.length ? [{ id: "rest", members: rest }] : [])];
    return { groups, scene: { kind: "bars", groups } as Scene, tone: voices.map((v) => toneOf(v.reason)), focus: voices.map((v): Tone => (v.reason === top?.complaint ? toneOf(v.reason) : "dim")), none: voices.length - clear.length, restKinds: Math.max(0, by.length - shown) };
  }, [voices, top?.complaint]);
  const read = useCallback(async (i: number) => ({ voice: voices[i] }), [voices]);
  const name = (id: string) => (id === "rest" ? t("view.rest", { n: num(d.restKinds) }) : cname(id as Complaint));
  const size = (id: string) => num(d.groups.find((g) => g.id === id)?.members.length ?? 0);
  const label = (b: Box) => <p className="flex gap-2 text-[15px] font-semibold"><span>{name(b.id)}</span><span className="num font-normal text-muted">{size(b.id)}</span></p>;

  const color = top ? TOPIC_TEXT[topicOf(top.complaint)] : "";
  const quote = top?.quotes[0];
  const steps = [
    {
      id: "reason",
      text: (
        <>
          <header className="flex items-center gap-3 lg:gap-4">
            <GameIcon game={game} size={52} />
            <div className="min-w-0">
              <h1 className="line-clamp-2 text-lg !leading-tight lg:text-2xl"><bdi>{game.name}</bdi></h1>
              <p className="text-[15px] text-muted">{t("view.leaveRate", { n: num(voices.length), p: pct(shareOf(voices.length, r.counts.reviews)), m: num(r.counts.reviews) })}{voices.length < SMALL_QUIT && <> · {t("report.small")}</>}</p>
            </div>
          </header>
          <h2 className="mt-5 lg:mt-10"><span className="block text-[15px] !font-semibold !tracking-normal text-muted lg:text-lg">{t("view.main")}</span><span className={`mt-1 block text-[clamp(1.9rem,7.6vw,2.5rem)] !leading-[1.08] lg:mt-2 lg:text-5xl ${color}`}>{top ? cname(top.complaint) : t("library.noReason")}</span></h2>
          {top && <p className="mt-2 text-[15px] lg:mt-4 lg:text-lg">{t("view.gameTop", { p: pct(top.share), n: num(voices.length) })}</p>}
        </>
      ),
    },
    ...(quote ? [{
      id: "voice",
      text: (
        <>
          <h2 className="text-[15px] !font-semibold !tracking-normal text-muted lg:text-lg">{t("view.voice")} <span className={color}>{cname(top.complaint)}</span></h2>
          <blockquote lang="en" dir="ltr" className="mt-3 text-start"><p className="line-clamp-5 text-lg font-semibold leading-snug lg:line-clamp-[9] lg:text-[1.75rem]">“{quote.text}”</p><footer className="mt-2 text-sm"><Stars n={quote.score} /></footer></blockquote>
        </>
      ),
    }] : []),
  ];

  return (
    <>
      <Story steps={steps} beside={check} end={t(r.plan ? "view.plan" : "view.first")} stage={(step) => d.groups.length > 0 && (
        <div className="flex h-full flex-col">
          <div className="mb-3 lg:mb-5"><Legend />{d.restKinds > 0 && <p className="mt-1.5 text-sm text-muted">{t("view.restNote")}</p>}</div>
          <div className="min-h-0 flex-1"><Stage count={voices.length} scene={d.scene} tone={step ? d.focus : d.tone} read={read} label={d.groups.map((g) => `${name(g.id)}: ${size(g.id)}`).join(". ")} box={label} /></div>
        </div>
      )} />
      <div className="wrap pb-10"><Decision game={game} r={r} voices={voices} lang={lang} none={d.none} mix={mix} check={check} /></div>
    </>
  );
}

function Decision({ game, r, voices, lang, none, mix, check }: { check?: ReactNode; game: Game; r: Report; voices: Voice[]; lang: "en" | "he"; none: number; mix: Mix | null }) {
  const { t, num, pct, cname } = useLang();
  const idea = r.idea;
  const proof = voices.filter((v) => v.reason === r.top?.complaint);
  const main = (r.timelines.play?.points.length ?? 0) >= 2 ? r.timelines.play : r.timelines.appstore;
  const trend = r.top ? trendOf(main, r.top.complaint) : null;
  return (
    <div className="pt-10">
      {check && <div className="mb-8">{check}</div>}
      {r.plan ? <ActionPlan plan={r.plan} gameId={game.id} mix={mix} leaving={voices.length} /> : idea && (
        <section data-reveal aria-labelledby="first" className="rounded-[28px] bg-white p-6 sm:p-9">
          <h2 id="first" className="text-lg !font-semibold !tracking-normal text-muted">{t("view.first")}</h2>
          <p className="mt-3 max-w-3xl text-2xl font-semibold leading-snug sm:text-3xl">{idea.change[lang]}</p>
          <dl className="mt-7 grid gap-x-12 gap-y-5 border-t border-line pt-5 sm:grid-cols-2">
            {(["primary", "guardrail"] as const).map((k) => <div key={k}><dt className="text-muted">{t(`view.${k}`)}</dt><dd className="mt-1 text-lg font-semibold">{idea[k][lang]}</dd></div>)}
          </dl>
        </section>
      )}
      {trend && trend.direction !== "flat" && (
        <section className="mt-12 flex flex-wrap items-center gap-x-5 gap-y-3" aria-labelledby="trend">
          <h2 id="trend" className="w-full text-lg !font-semibold !tracking-normal text-muted">{t("trend.title")}</h2>
          <p className="text-xl"><span className="font-semibold">{cname(trend.complaint)}.</span> {t("trend.change", { a: pct(trend.from), b: pct(trend.to) })}</p>
          <TrendPill direction={trend.direction} />
        </section>
      )}
      {!r.plan && proof.length > 0 && (
        <details className="group mt-12 border-y border-line">
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold">{t("view.proof", { n: num(proof.length) })}<span aria-hidden="true" className="text-2xl transition-transform group-open:rotate-45">+</span></summary>
          <Reviews list={proof} gameId={game.id} translate={r.engine === "ai"} />
        </details>
      )}
      {none > 0 && <p className="mt-4 text-sm text-muted">{t("view.sideSub", { n: num(none) })}</p>}
    </div>
  );
}

function Reviews({ list, gameId, translate }: { list: Pick<Quote, "id" | "text" | "score">[]; gameId: string; translate: boolean }) {
  const { translate: on } = useFeatures();
  return <ul className="grid gap-x-12 pb-6 sm:grid-cols-2">{list.map((v) => <li key={v.id} className="border-t border-line py-5"><p lang="en" dir="auto" className="leading-relaxed">{v.text}</p><p className="mt-2 text-sm"><Stars n={v.score} /></p>{translate && on && <Translation id={v.id} gameId={gameId} />}</li>)}</ul>;
}

function ActionPlan({ plan, gameId, mix, leaving }: { plan: Plan; gameId: string; mix: Mix | null; leaving: number }) {
  const { t, num } = useLang();
  return (
    <section aria-labelledby="plan">
      <h2 data-reveal id="plan" className="text-3xl sm:text-4xl">{t("view.plan")}</h2>
      <p className="mt-2 max-w-3xl text-muted">{mix ? t(!mix.other ? "view.planBaseLeaving" : mix.leaving === leaving ? "view.planBaseAll" : "view.planBase", { t: num(mix.total), l: num(mix.leaving), q: num(leaving), o: num(mix.other) }) : t("view.planSub", { n: num(plan.read) })}</p>
      <ol className="mt-7 space-y-4">{plan.actions.map((a, i) => <li key={a.title.en} data-reveal style={{ "--d": i } as React.CSSProperties}><ActionCard a={a} n={i + 1} gameId={gameId} /></li>)}</ol>
    </section>
  );
}

const FOLD = "flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 font-semibold";
function ActionCard({ a, n, gameId }: { a: Action; n: number; gameId: string }) {
  const { t, lang, num } = useLang();
  const topic = topicOf(a.complaint);
  const plus = <span aria-hidden="true" className="text-2xl transition-transform group-open:rotate-45">+</span>;
  return (
    <article className="rounded-[28px] bg-white p-6 pb-2 sm:p-9 sm:pb-3">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-muted">
        <span className="flex items-center gap-2 font-semibold text-ink"><span aria-hidden="true" className={`size-2.5 rounded-full ${TOPIC_BG[topic]}`} />{t(`view.${a.kind}`)}</span>
        <span>{t("view.by", { n: num(a.proof.length) })}</span>
      </p>
      <h3 className="mt-3 max-w-3xl text-2xl !leading-snug sm:text-[1.75rem]"><span className="num">{n}.</span> {a.title[lang]}</h3>
      <p className="mt-3 max-w-3xl text-lg leading-relaxed text-muted">{a.why[lang]}</p>
      <details className="group mt-6 border-t border-line" open={n === 1}>
        <summary className={FOLD}>{t("view.how")}{plus}</summary>
        <ol className="max-w-3xl list-decimal space-y-3 ps-6 text-lg leading-relaxed">{a.steps.map((s) => <li key={s.en}>{s[lang]}</li>)}</ol>
        <dl className="grid gap-x-12 gap-y-4 py-6 sm:grid-cols-2">
          {(["metric", "guardrail"] as const).map((k) => <div key={k}><dt className="text-muted">{t(k === "metric" ? "view.primary" : "view.guardrail")}</dt><dd className="mt-1 text-lg font-semibold">{a[k][lang]}</dd></div>)}
        </dl>
      </details>
      <details className="group border-t border-line">
        <summary className={FOLD}>{t("view.readAll", { n: num(a.proof.length) })}{plus}</summary>
        <Reviews list={a.proof} gameId={gameId} translate />
      </details>
    </article>
  );
}

/** A game page with a button that looks for new reviews. When the site cannot save, the updated page is kept here, for this visitor only. */
export function LiveGame(saved: GameView) {
  const { t, num } = useLang();
  const { refresh } = useFeatures();
  const router = useRouter();
  const [view, setView] = useState<GameView | null>(null);
  const [at, setAt] = useState<Prog | null>(null);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  async function run() {
    setNote(null);
    setAt({ step: "fetch" });
    try {
      await postSse("/api/scan", { gameId: saved.game.id }, (e) => {
        if (e.event !== "done") return setAt(e.data as Prog);
        const { scan, view } = e.data as { scan: Scan; view?: GameView | null };
        setNote({ text: !scan.fresh ? t("scan.noFresh") : `${t("scan.fresh", { n: num(scan.fresh) })}${view ? ` ${t("scan.onlyYou")}` : ""}` });
        if (view) setView(view);
        else if (scan.fresh) router.refresh();
      });
    } catch (e) {
      setNote({ bad: true, text: e instanceof RequestError ? t(`err.${e.code}` as Key, e.vars) : t("err.generic") });
    }
    setAt(null);
  }
  const shown = view ?? saved;
  const step = at && at.step !== "done" ? t(`scan.${at.step}` as Key) : null;
  const text = step ?? note?.text;
  return (
    <>
      <GameReport key={shown.report.builtAt} {...shown} check={refresh && <button type="button" onClick={run} disabled={!!at} className="pill whitespace-nowrap border border-ink/35 disabled:opacity-60 max-sm:!px-3 max-sm:!text-sm">{t(at ? "scan.running" : "scan.now")}</button>} />
      {/* Floats over the page: on a phone the first screen has no room left for another line. */}
      <div className="pointer-events-none fixed inset-x-4 top-20 z-40 flex justify-center">
        <p role={note?.bad ? "alert" : "status"} className={text ? "pointer-events-auto flex items-center gap-4 rounded-2xl border border-ink/20 bg-white px-5 py-3 text-[15px] shadow-xl" : "sr-only"}>
          {text}
          {!step && note && <button type="button" onClick={() => setNote(null)} aria-label={t("scan.close")} className="-me-2 grid size-9 shrink-0 place-items-center text-xl">×</button>}
        </p>
      </div>
    </>
  );
}
