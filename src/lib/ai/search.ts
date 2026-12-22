import type { Labeled } from "../aggregate";
import type { Complaint } from "../types";

export type Filter = { topic?: Complaint; keywords?: string[]; mood?: "positive" | "negative"; leaving?: boolean; recent?: boolean };

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Matches from the start of a word, so "crash" also finds "crashes". */
const wordStart = (k: string) => new RegExp(`(?<![\\p{L}\\p{N}])${escape(k.toLowerCase().trim())}`, "u");

/** Every review that fits the filter, best examples first. The length of the result is an exact count. */
export function searchReviews(x: Labeled[], f: Filter): Labeled[] {
  const words = (f.keywords ?? []).filter((k) => k.trim().length > 1).map(wordStart);
  const hits = (l: Labeled) => words.filter((w) => w.test(l.r.text.toLowerCase())).length;
  return x
    .filter((l) => (!f.topic || l.c.complaints.includes(f.topic)) && (!f.mood || l.c.sentiment === f.mood) && (!f.leaving || (l.c.quit_signal && l.c.sentiment === "negative")))
    .map((l) => ({ l, h: hits(l) }))
    .filter(({ h }) => !words.length || h > 0)
    .map(({ l, h }) => ({ l, s: h * 3 + (l.c.quit_signal ? 1 : 0) + (l.r.text.length >= 60 && l.r.text.length <= 500 ? 2 : 0) }))
    .sort((a, b) => (f.recent ? 0 : b.s - a.s) || b.l.r.date.localeCompare(a.l.r.date))
    .map(({ l }) => l);
}

/** The first `n`, but without letting one complaint fill the list when no topic was asked for. */
export function spread(found: Labeled[], n: number, topic?: Complaint): Labeled[] {
  if (topic) return found.slice(0, n);
  const cap = Math.ceil(n / 3), used = new Map<string, number>();
  const picked = found.filter((l) => {
    const k = l.c.complaints[0] ?? l.c.sentiment, c = used.get(k) ?? 0;
    used.set(k, c + 1);
    return c < cap;
  });
  return [...picked, ...found.filter((l) => !picked.includes(l))].slice(0, n);
}
