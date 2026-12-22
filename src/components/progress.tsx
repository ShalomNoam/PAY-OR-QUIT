"use client";
import type { Key } from "@/i18n";
import { useLang } from "./lang";
export type Step = "fetch" | "classify" | "compare" | "report" | "done";
export type Prog = { step: Step; done?: number; total?: number };

export function Steps({ steps, at }: { steps: Step[]; at: Prog }) {
  const { t, num } = useLang();
  const i = steps.indexOf(at.step);
  return (
    <ol className="flex flex-wrap gap-2" aria-live="polite">
      {steps.map((s, k) => (
        <li key={s} aria-current={k === i ? "step" : undefined} className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${k < i || at.step === "done" ? "bg-sage text-ink" : k === i ? "bg-lavender text-ink" : "bg-line text-muted"}`}>
          {k === i && at.step !== "done" && <span className="size-2 animate-pulse rounded-full bg-ink" />}
          {t(`scan.${s}` as Key)}
          {k === i && at.total ? <span className="num" dir="ltr">{num(at.done ?? 0)}/{num(at.total)}</span> : null}
        </li>
      ))}
    </ol>
  );
}
