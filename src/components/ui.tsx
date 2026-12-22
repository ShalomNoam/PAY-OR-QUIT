"use client";
import Image from "next/image";
import { useState } from "react";
import type { Game, Quote } from "@/lib/types";
import { useLang } from "./lang";

export const Arrow = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 20 20" className={`flip size-4 ${className}`} aria-hidden="true"><path d="M4 10h12m-5-5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
export const Spark = ({ className = "size-4" }: { className?: string }) => (
  <svg viewBox="0 0 20 20" className={className} aria-hidden="true"><path d="M10 1c.9 5.2 3 7.700 9 9-6 1.300-8.100 3.800-9 9-.9-5.200-3-7.700-9-9 6-1.300 8.100-3.800 9-9z" fill="currentColor" /></svg>
);
export function GameIcon({ game, size = 64 }: { game: Pick<Game, "icon" | "name">; size?: number }) {
  return <Image loading={size > 80 ? "eager" : "lazy"} src={game.icon} alt="" width={size} height={size} className="shrink-0 bg-line" style={{ width: size, height: size, borderRadius: size * 0.24 }} />;
}

const TREND = { down: ["bg-sage", "↓"], up: ["bg-coral", "↑"] } as const;
export function TrendPill({ direction }: { direction: "up" | "down" }) {
  const { t } = useLang();
  const [cls, icon] = TREND[direction];
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold text-ink ${cls}`}><span aria-hidden="true">{icon}</span>{t(`trend.${direction}`)}</span>;
}

export function Stars({ n }: { n: number }) {
  const { t } = useLang();
  return <span role="img" aria-label={t("quote.stars", { n })} dir="ltr" className="tracking-tight text-ink">{"★".repeat(n)}<span className="text-ink/25">{"★".repeat(5 - n)}</span></span>;
}

export function QuoteMeta({ q }: { q: Quote }) {
  const { date } = useLang();
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
      <Stars n={q.score} />
      <span>{date(q.date)}</span>
    </div>
  );
}

const translations = new Map<string, string>();
export function Translation({ id, gameId }: { id: string; gameId: string }) {
  const { lang, t } = useLang();
  const [state, setState] = useState<{ open: boolean; busy?: boolean; text?: string; error?: string }>({ open: false });
  if (lang !== "he") return null;
  async function toggle() {
    if (state.open) return setState({ open: false });
    const hit = translations.get(id);
    if (hit) return setState({ open: true, text: hit });
    setState({ open: true, busy: true });
    try {
      const r = await fetch("/api/translate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ gameId, reviewId: id }) });
      const j = await r.json();
      if (!r.ok) return setState({ open: true, error: j.error.code === "ai_unavailable" ? t("err.ai_unavailable") : t("err.generic") });
      translations.set(id, j.text);
      setState({ open: true, text: j.text });
    } catch {
      setState({ open: true, error: t("err.generic") });
    }
  }
  return (
    <div className="text-sm">
      <button type="button" onClick={toggle} aria-expanded={state.open} className="min-h-11 font-semibold underline underline-offset-4">{t(state.open ? "quote.original" : "quote.translate")}</button>
      {state.open && <p lang="he" dir="rtl" role="status" className="leading-relaxed">{state.busy ? t("quote.translating") : (state.text ?? state.error)}</p>}
    </div>
  );
}
