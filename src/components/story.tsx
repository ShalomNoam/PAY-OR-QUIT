"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLang } from "./lang";

/** How long a step stays, in ms, before the same scroll may carry on to the next one. */
const STAY = 900;

/**
 * A few short steps beside one stage that stays in place. Scrolling, or the button, moves between them.
 * `slow` gives every step more room, stops one hard scroll at the next step, and holds the last one.
 */
export function Story({ steps, stage, end, slow, beside }: { slow?: boolean; steps: { id: string; text: ReactNode }[]; stage: (step: number) => ReactNode; /** Button text on the last step: what comes after the story. */ end: string; /** Shown next to the "continue" link, on the first step only. */ beside?: ReactNode }) {
  const { t } = useLang();
  const box = useRef<HTMLElement>(null);
  const pinned = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const n = steps.length;
  // Length of one step in svh, and how much of a step the last one stays before the page moves on.
  const len = slow ? 90 : 60, hold = slow ? 0.6 : 0;
  // How far the page scrolls while the stage stays in place. Taken from the page itself: the window height changes when a phone hides its address bar.
  const travel = () => (box.current?.offsetHeight ?? 0) - (pinned.current?.offsetHeight ?? 0);
  useEffect(() => {
    let id = 0;
    const read = () => {
      const r = box.current?.getBoundingClientRect();
      if (!r) return;
      const one = Math.max(1, travel() / (n - 1 + hold));
      setAt(Math.min(n - 1, Math.max(0, Math.round((64 - r.top) / one))));
    };
    const on = () => {
      cancelAnimationFrame(id);
      id = requestAnimationFrame(read);
    };
    read();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(id);
      removeEventListener("scroll", on);
      removeEventListener("resize", on);
    };
  }, [n, hold]);
  // Mouse and trackpad: scrolling down waits a moment at each step. Touch has its own rule below.
  useEffect(() => {
    const el = box.current;
    if (!slow || !el) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id = 0, aim = 0, last = 0, step = -1, since = -Infinity;
    const stop = () => {
      cancelAnimationFrame(id);
      id = 0;
    };
    const glide = (time: number) => {
      const left = aim - scrollY, k = still ? 1 : 1 - Math.exp(-(time - last) / 70);
      last = time;
      const there = Math.abs(left) < 1.5;
      scrollTo({ top: there ? aim : scrollY + Math.max(1, left * k), behavior: "instant" });
      id = there ? 0 : requestAnimationFrame(glide);
    };
    const wheel = (e: WheelEvent) => {
      if (matchMedia("(pointer: coarse)").matches) return stop();
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (e.deltaY <= 0) return stop();
      // An open review that still has text below scrolls by itself.
      const inner = (e.target as Element).closest(".overflow-y-auto");
      if (inner && inner.scrollTop + inner.clientHeight < inner.scrollHeight - 1) return;
      const b = el.getBoundingClientRect(), start = scrollY + b.top - 64, one = travel() / (n - 1 + hold);
      const here = Math.min(n - 1, Math.max(0, Math.floor((scrollY - start + 3) / one)));
      const time = performance.now();
      if (here !== step) [since, step] = [step < 0 || here < step ? -Infinity : time, here];
      const wait = time - since < STAY;
      // After the last step the page scrolls as usual.
      if (here === n - 1 && !wait) return stop();
      e.preventDefault();
      const limit = start + (wait ? here : here + 1) * one;
      const by = e.deltaMode === 1 ? e.deltaY * 20 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
      aim = Math.max(scrollY, Math.min(limit, (id ? aim : scrollY) + by));
      if (!id && aim > scrollY + 0.5) {
        last = time;
        id = requestAnimationFrame(glide);
      }
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      stop();
      el.removeEventListener("wheel", wheel);
    };
  }, [slow, n, hold]);
  // Touch: one swipe moves one step, however long or fast it is. The stage stays in place anyway, so nothing visible is held back.
  // Before the first step and after the last one the page scrolls as usual.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let y0 = 0, x0 = 0, mode: "new" | "page" | "step" | "done" = "page", goal = 0, went = -Infinity;
    const start = (e: TouchEvent) => {
      mode = e.touches.length === 1 ? "new" : "page";
      [x0, y0] = [e.touches[0].clientX, e.touches[0].clientY];
    };
    const move = (e: TouchEvent) => {
      if (mode === "page") return;
      const dy = y0 - e.touches[0].clientY, dx = x0 - e.touches[0].clientX, dir = Math.sign(dy);
      const top = el.getBoundingClientRect().top - 64, one = travel() / (n - 1 + hold);
      if (mode === "new") {
        if (!dy && !dx) return;
        // While the last move is still running, count from where it is going. -1 is just above the story.
        const here = performance.now() - went < 700 ? goal : top > 2 ? -1 : Math.min(n - 1, Math.round(-top / one));
        const to = here + dir;
        const inner = (e.target as Element).closest(".overflow-y-auto");
        const reads = inner && (dir > 0 ? inner.scrollTop + inner.clientHeight < inner.scrollHeight - 1 : inner.scrollTop > 0);
        const far = here < 0 && top > innerHeight * 0.6, past = -top > travel() + 2;
        if (!e.cancelable || Math.abs(dx) > Math.abs(dy) || reads || far || past || to < 0 || to > n - 1) {
          mode = "page";
          return;
        }
        [mode, goal] = ["step", to];
      }
      if (e.cancelable) e.preventDefault();
      if (mode === "step" && Math.abs(dy) > 24) {
        [mode, went] = ["done", performance.now()];
        scrollTo({ top: scrollY + top + goal * one, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
      }
    };
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    return () => {
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
    };
  }, [n, hold]);
  const next = () => {
    const r = box.current!.getBoundingClientRect();
    const top = at === n - 1 ? r.bottom - 64 : r.top - 64 + ((at + 1) / (n - 1 + hold)) * travel();
    scrollTo({ top: scrollY + top, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  return (
    <section ref={box} className="relative" style={{ height: `calc(${100 + (n - 1 + hold) * len}svh - 4rem)` }}>
      {/* svh, not dvh: dvh changes in the middle of a swipe when a phone hides its address bar, and the page would jump. */}
      <div ref={pinned} className="sticky top-16 h-[calc(100svh-4rem)] overflow-hidden">
        <div className="wrap grid h-full grid-rows-[auto_minmax(0,1fr)] gap-x-14 gap-y-5 pb-4 pt-6 max-lg:[@media(max-height:700px)]:gap-y-2 max-lg:[@media(max-height:700px)]:pb-1 max-lg:[@media(max-height:700px)]:pt-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-rows-1 lg:py-10">
          <div className="lg:self-center">
            <div className="grid">
              {steps.map((s, i) => <div key={s.id} inert={i !== at} className={`col-start-1 row-start-1 transition-opacity ${i === at ? "duration-200" : "pointer-events-none opacity-0 duration-100"}`}>{s.text}</div>)}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 lg:mt-6">
              <button type="button" onClick={next} className="inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4">{at === n - 1 ? end : t("view.next")}<span aria-hidden="true">↓</span></button>
              {beside && <div inert={at !== 0} className={at === 0 ? "" : "invisible"}>{beside}</div>}
            </div>
          </div>
          <div className="min-h-0">{stage(at)}</div>
        </div>
      </div>
    </section>
  );
}
