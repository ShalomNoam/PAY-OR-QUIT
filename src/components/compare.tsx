"use client";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useTransition } from "react";
import { shareOf } from "@/lib/aggregate";
import type { Box, Scene } from "@/lib/dots";
import { type Complaint, type Game } from "@/lib/types";
import type { Voice } from "@/lib/voices";
import { LLink, useLang, withLang } from "./lang";
import { GameIcon } from "./ui";
import { Legend, SideLabel, Stage, toneOf } from "./stage";

type Side = { game: Game; reviews: number; voices: Voice[] };
export function Compare({ options, a, b }: { options: { id: string; name: string }[]; a: Side | null; b: Side | null }) {
  const { t, lang, num, pct, cname } = useLang();
  const router = useRouter();
  const [busy, start] = useTransition();
  const go = (x?: string, y?: string) => start(() => router.replace(withLang(`/compare?a=${x ?? ""}&b=${y ?? ""}`, lang), { scroll: false }));
  const same = !!a && !!b && a.game.id === b.game.id;

  const d = useMemo(() => {
    if (!a || !b || same) return null;
    const voices = [...a.voices, ...b.voices];
    const pick = (c: Complaint | null, side: 0 | 1) => voices.flatMap((v, i) => (v.reason === c && (i < a.voices.length ? 0 : 1) === side ? [i] : []));
    const ids = [...new Set(voices.map((v) => v.reason))].filter((x) => x !== null);
    const total = (c: Complaint) => voices.filter((v) => v.reason === c).length;
    // The six biggest reasons across both games, then the reviews without a clear one.
    const rows: (Complaint | null)[] = [...ids.sort((x, y) => total(y) - total(x)).slice(0, 6), null];
    const set = (side: 0 | 1) => rows.map((c) => ({ id: c ?? "none", members: pick(c, side) }));
    const scene: Scene = { kind: "versus", a: set(0), b: set(1) };
    return { voices, scene, tone: voices.map((v) => toneOf(v.reason)) };
  }, [a, b, same]);
  const read = useCallback(async (i: number) => (d && a && b ? { voice: d.voices[i], game: (i < a.voices.length ? a : b).game.name } : null), [d, a, b]);
  const rowCount = d?.scene.kind === "versus" ? d.scene.a.length : 0;
  const label = (x: Box) => {
    if (d?.scene.kind !== "versus") return null;
    const i = d.scene.a.findIndex((g) => g.id === x.id);
    const counts: [number, number] = [d.scene.a[i].members.length, d.scene.b[i].members.length];
    // Each game's share is out of its own leaving players, so a bigger game does not look worse.
    return <SideLabel b={x} name={x.id === "none" ? t("view.none") : cname(x.id as Complaint)} counts={counts} shares={[shareOf(counts[0], a!.voices.length), shareOf(counts[1], b!.voices.length)]} />;
  };

  const pick = (id: "a" | "b", s: Side | null) => (
    // The visible name wraps in full; the native select lies invisibly on top of it.
    <div className={`relative flex min-w-0 flex-col gap-2 rounded-2xl py-2 focus-within:outline-3 focus-within:outline-offset-4 focus-within:outline-ink ${id === "a" ? "items-start" : "items-end text-end"}`}>
      {s && <GameIcon game={s.game} size={52} />}
      <p className="flex items-center gap-2 text-lg font-semibold leading-tight sm:text-2xl"><bdi>{s?.game.name ?? t(`compare.${id}`)}</bdi><svg viewBox="0 0 12 8" className="w-3 shrink-0" aria-hidden="true"><path d="m1 1.500 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></p>
      {s && <p className="text-[15px] text-muted">{t("view.leaveRate", { n: num(s.voices.length), p: pct(shareOf(s.voices.length, s.reviews)), m: num(s.reviews) })}</p>}
      <select aria-label={t(`compare.${id}`)} value={s?.game.id ?? ""} onChange={(e) => (id === "a" ? go(e.target.value, b?.game.id) : go(a?.game.id, e.target.value))} className="absolute inset-0 size-full opacity-0">
        {!s && <option value="" />}
        {options.map((o) => <option key={o.id} value={o.id} dir="auto">{o.name}</option>)}
      </select>
    </div>
  );
  return (
    <div className="wrap pb-10 pt-8 sm:pt-12">
      <h1 className="text-4xl sm:text-5xl">{t("compare.title")}</h1>
      <div className="mt-6 grid grid-cols-2 gap-5 sm:mt-10">{pick("a", a)}{pick("b", b)}</div>
      {same && <p className="mt-8" role="status">{t("compare.same")}</p>}
      {d && a && b && (
        <div className={`mt-6 transition-opacity ${busy ? "opacity-50" : ""}`} aria-busy={busy}>
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2"><Legend /><p className="text-sm text-muted">{t("compare.share")}</p></div>
          <div style={{ height: rowCount * 92 + 136 }}><Stage key={`${a.game.id}-${b.game.id}`} count={d.voices.length} scene={d.scene} tone={d.tone} read={read} pin label={`${a.game.name}: ${num(a.voices.length)}. ${b.game.name}: ${num(b.voices.length)}.`} box={label} /></div>
          <div className="mt-6 flex justify-between gap-5">{[a, b].map((s) => <LLink key={s.game.id} href={`/game/${s.game.id}`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{t("compare.report")}<span className="sr-only">: {s.game.name}</span></LLink>)}</div>
        </div>
      )}
    </div>
  );
}
