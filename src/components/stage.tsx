"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { layout, membersOf, type Box, type Scene } from "@/lib/dots";
import { TOPICS, topicOf, type Complaint, type Topic } from "@/lib/types";
import type { Voice } from "@/lib/voices";
import { useLang } from "./lang";
import { Stars } from "./ui";

export type Tone = Topic | "none" | "plain" | "dim";
export const toneOf = (c: Complaint | null): Tone => (c ? topicOf(c) : "none");
const RGB: Record<Tone, [number, number, number]> = { ads: [255, 107, 87], pay: [255, 194, 75], bugs: [169, 133, 255], play: [108, 195, 247], none: [118, 108, 146], plain: [236, 231, 246], dim: [56, 48, 84] };
/** Written out in full so Tailwind finds the class names. */
export const TOPIC_BG: Record<Topic, string> = { ads: "bg-ads", pay: "bg-pay", bugs: "bg-bugs", play: "bg-play" };
export const TOPIC_TEXT: Record<Topic, string> = { ads: "text-ads-ink", pay: "text-pay-ink", bugs: "text-bugs-ink", play: "text-play-ink" };
const MOVE = 600;

type Frame = { x: Float32Array; y: Float32Array; r: Float32Array; a: Float32Array; c: Float32Array };
const frame = (n: number): Frame => ({ x: new Float32Array(n), y: new Float32Array(n), r: new Float32Array(n), a: new Float32Array(n), c: new Float32Array(n * 3) });
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * A canvas of dots plus the review that is open under it.
 * `read` returns the review behind a dot. `box` draws the label of a group.
 */
export function Stage({ count, scene, tone, read, label, box, pin }: {
  count: number;
  scene: Scene;
  tone: Tone[];
  read: (i: number) => Promise<{ voice: Voice; game?: string } | null>;
  label: string;
  box?: (b: Box) => ReactNode;
  /** Keeps the open review on screen when the stage is taller than the window. */
  pin?: boolean;
}) {
  const { t, lang, date } = useLang();
  const rtl = lang === "he";
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const now = useRef<Frame | null>(null);
  const picked = useRef(-1);
  const redraw = useRef<() => void>(() => {});
  const ask = useRef(0);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [open, setOpen] = useState<{ voice: Voice; game?: string } | null>(null);
  const plan = useMemo(() => (size ? layout(scene, size.w, size.h, rtl) : null), [scene, size, rtl]);

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }));
    ro.observe(host.current!);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!plan || !size) return;
    const el = canvas.current!, ctx = el.getContext("2d")!;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (el.width !== size.w * dpr || el.height !== size.h * dpr) {
      el.width = size.w * dpr;
      el.height = size.h * dpr;
    }
    const first = !now.current;
    const cur = (now.current ??= frame(count));
    const to = frame(count);
    for (let i = 0; i < count; i++) {
      const p = plan.at.get(i);
      to.x[i] = p ? p[0] : plan.rest ? plan.rest[0] : cur.x[i];
      to.y[i] = p ? p[1] : plan.rest ? plan.rest[1] : cur.y[i];
      to.r[i] = plan.r;
      to.a[i] = p ? 1 : 0;
      to.c.set(RGB[tone[i]], i * 3);
    }
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches || first;
    const from: Frame = { x: cur.x.slice(), y: cur.y.slice(), r: cur.r.slice(), a: cur.a.slice(), c: cur.c.slice() };
    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size.w, size.h);
      for (let i = 0; i < count; i++) {
        if (cur.a[i] < 0.02) continue;
        ctx.globalAlpha = cur.a[i];
        ctx.fillStyle = `rgb(${cur.c[i * 3] | 0} ${cur.c[i * 3 + 1] | 0} ${cur.c[i * 3 + 2] | 0})`;
        ctx.beginPath();
        ctx.arc(cur.x[i], cur.y[i], cur.r[i], 0, 7);
        ctx.fill();
      }
      const p = picked.current;
      if (p >= 0 && cur.a[p] > 0.02) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(cur.x[p], cur.y[p], Math.max(cur.r[p], 4), 0, 7);
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cur.x[p], cur.y[p], Math.max(cur.r[p], 4) + 5, 0, 7);
        ctx.stroke();
      }
    };
    redraw.current = draw;
    let id = 0;
    const start = performance.now();
    const tick = (time: number) => {
      const gone = still ? Infinity : time - start;
      for (let i = 0; i < count; i++) {
        const k = ease(Math.min(1, Math.max(0, gone / MOVE)));
        cur.x[i] = from.x[i] + (to.x[i] - from.x[i]) * k;
        cur.y[i] = from.y[i] + (to.y[i] - from.y[i]) * k;
        cur.r[i] = from.r[i] + (to.r[i] - from.r[i]) * k;
        cur.a[i] = from.a[i] + (to.a[i] - from.a[i]) * k;
        for (let j = i * 3; j < i * 3 + 3; j++) cur.c[j] = from.c[j] + (to.c[j] - from.c[j]) * k;
      }
      draw();
      if (gone < MOVE) id = requestAnimationFrame(tick);
    };
    if (still) tick(start);
    else id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [plan, size, tone, count]);

  async function show(i: number) {
    if (i === picked.current) return;
    picked.current = i;
    redraw.current();
    const mine = ++ask.current;
    const got = await read(i);
    if (mine === ask.current && got) setOpen(got);
  }
  function near(e: React.MouseEvent) {
    const c = now.current, b = canvas.current!.getBoundingClientRect();
    if (!c) return;
    const x = e.clientX - b.left, y = e.clientY - b.top;
    let best = -1, d = Math.max(18, c.r[0] + 3) ** 2;
    for (let i = 0; i < count; i++) {
      const q = (c.x[i] - x) ** 2 + (c.y[i] - y) ** 2;
      if (c.a[i] > 0.5 && q < d) [best, d] = [i, q];
    }
    if (best >= 0) show(best);
  }
  function next() {
    const all = membersOf(scene).filter((i) => tone[i] !== "dim");
    // A stride through the list, so each press lands somewhere new.
    if (all.length) show(all[(all.indexOf(picked.current) + 1 + Math.floor(all.length * 0.382)) % all.length]);
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div ref={host} className="relative min-h-0 flex-1">
        <canvas ref={canvas} role="img" aria-label={label} onClick={near} className="absolute inset-0 size-full cursor-pointer" />
        {plan && box && <div key={plan.boxes.map((b) => b.id).join()} className="dot-labels pointer-events-none absolute inset-0">{plan.boxes.map((b, i) => <div key={`${b.id}-${i}`} className="absolute" style={{ left: b.x, top: b.y, width: b.w, height: b.h }}>{box(b)}</div>)}</div>}
      </div>
      <div inert={scene.kind === "one"} className={`mt-3 flex shrink-0 items-start gap-4 border-t border-line pt-3 ${scene.kind === "one" ? "invisible" : ""} ${pin ? "sticky bottom-0 z-10 h-[124px] bg-canvas pb-4" : "h-[104px] [@media(max-height:700px)]:h-[76px] max-lg:[@media(max-height:700px)]:pe-14"}`}>
        <div className="h-full min-w-0 flex-1" aria-live="polite"><div key={open?.voice.id} className="h-full overflow-y-auto overscroll-contain pb-2" tabIndex={open ? 0 : undefined}>
          {open ? (
            <>
              <p lang="en" dir="auto" className="text-[15px] leading-snug">{open.voice.text}</p>
              <p className="mt-1.5 flex flex-wrap gap-x-3 text-sm text-muted"><Stars n={open.voice.score} />{open.game && <bdi>{open.game}</bdi>}<span className="hidden sm:inline">{date(open.voice.date)}</span></p>
            </>
          ) : <p className={`text-muted ${pin ? "" : "max-lg:[@media(max-height:700px)]:text-sm max-lg:[@media(max-height:700px)]:leading-tight"}`}>{t("view.hint")}</p>}
        </div></div>
        <button type="button" onClick={next} className="pill shrink-0 border border-ink/35 text-sm">{t("view.read")}</button>
      </div>
    </div>
  );
}

/** What the four colors mean. Shown next to every chart that uses them. */
export function Legend() {
  const { t } = useLang();
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted sm:gap-x-5">
      {TOPICS.map((k) => <li key={k} className="flex items-center gap-1.5 sm:gap-2"><span aria-hidden="true" className={`size-2.5 rounded-full ${TOPIC_BG[k]}`} />{t(`topic.${k}`)}</li>)}
    </ul>
  );
}

/** Row label when two sides grow from the middle. The name is written once, on the first side; both sides show their count. */
export function SideLabel({ b, name, counts, shares }: { b: Box; name: string; counts: [number, number]; /** When given, the share is the main figure and the count is shown small beside it. */ shares?: [number, number] }) {
  const { lang, num, pct } = useLang();
  const onRight = b.x > 0, first = onRight === (lang === "he"), k = first ? 0 : 1;
  return (
    <p className={`flex items-baseline gap-2 text-sm font-semibold sm:text-[15px] ${onRight ? "flex-row" : "flex-row-reverse"}`} dir="ltr">
      {shares ? <><span className="num">{pct(shares[k])}</span><span className="num text-xs font-normal text-muted">{num(counts[k])}</span></> : <span className="num">{num(counts[k])}</span>}
      <span className={first ? "truncate" : "sr-only"} dir="auto">{name}</span>
    </p>
  );
}
