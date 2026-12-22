import { COMPLAINTS, sideOf, type Badge, type LibraryCard, type Topic, type Classification, type Complaint, type PainPoint, type Quote, type Report, type Review, type Timeline, type TimelinePoint } from "./types";

export const MIN_NEGATIVES = 30;
export const LOW_CONFIDENCE = 50;
/** Versions with fewer reviews than this are old installs or test builds; they would distort the version ranges. */
export const MIN_VERSION_REVIEWS = 5;
const CLEAR_DROP_REL = 0.3;
const CLEAR_DROP_ABS = 0.05;
const BASELINE_TOLERANCE = 0.02;

export type Labeled = { r: Review; c: Classification };

export function join(reviews: Review[], cls: Classification[]): Labeled[] {
  const m = new Map(cls.map((c) => [c.reviewId, c]));
  return reviews.flatMap((r) => (m.has(r.id) ? [{ r, c: m.get(r.id)! }] : []));
}
export const negatives = (x: Labeled[]) => x.filter((l) => l.c.sentiment === "negative");
export const quitters = (x: Labeled[]) => negatives(x).filter((l) => l.c.quit_signal);
const ratio = (a: number, b: number) => (b ? a / b : 0);
/** Part of a whole, 0 when the whole is empty. */
export const shareOf = ratio;

/** Splits 100 among the counts in proportion, by largest remainder, so the parts always add up to 100. */
export function perHundred(counts: number[]): number[] {
  const total = counts.reduce((a, b) => a + b, 0);
  if (!total) return counts.map(() => 0);
  const raw = counts.map((c) => (c * 100) / total);
  const out = raw.map(Math.floor);
  const order = raw.map((r, i) => ({ i, rest: r - Math.floor(r) })).sort((a, b) => b.rest - a.rest || counts[b.i] - counts[a.i]);
  for (let k = 0, left = 100 - out.reduce((a, b) => a + b, 0); k < left; k++) out[order[k % order.length].i]++;
  return out;
}

/** Two shares closer than this (3 percentage points) are called almost equal. */
export const CLOSE = 0.03;
/** Topics from the largest share down. `lead` holds the first topic and every topic almost equal to it. */
export function rankTopics(shares: Partial<Record<Topic, number>>): { order: Topic[]; lead: Topic[] } {
  const order = (Object.keys(shares) as Topic[]).sort((a, b) => (shares[b] ?? 0) - (shares[a] ?? 0));
  if (!order.length) return { order, lead: [] };
  const top = shares[order[0]] ?? 0;
  return { order, lead: order.filter((t) => top - (shares[t] ?? 0) < CLOSE - 1e-9) };
}

/** Share of a game's reviews written by players who say they are leaving. */
export const leaveRate = (c: Pick<LibraryCard, "quit" | "reviews">) => ratio(c.quit, c.reviews);
/** Highest leave rate first, or by name. Ties keep the name order. */
export function sortCards<T extends Pick<LibraryCard, "quit" | "reviews"> & { game: { name: string } }>(cards: T[], by: "rate" | "name"): T[] {
  const name = (a: T, b: T) => a.game.name.localeCompare(b.game.name, "en", { sensitivity: "base" });
  return [...cards].sort(by === "rate" ? (a, b) => leaveRate(b) - leaveRate(a) || name(a, b) : name);
}

/** Who is in a sample of reviews: players who say they are leaving, and other unhappy players. */
export function sampleMix(sample: Labeled[]) {
  const leaving = sample.filter((l) => l.c.quit_signal).length;
  return { total: sample.length, leaving, other: sample.length - leaving };
}

export function painMap(x: Labeled[]): PainPoint[] {
  const neg = negatives(x);
  return COMPLAINTS.map((complaint) => {
    const hit = neg.filter((l) => l.c.complaints.includes(complaint));
    const quitCount = hit.filter((l) => l.c.quit_signal).length;
    return { complaint, side: sideOf(complaint), count: hit.length, share: ratio(hit.length, neg.length), quitCount, quitRate: ratio(quitCount, hit.length) };
  })
    .filter((p) => p.count > 0)
    .sort((a, b) => b.count - a.count);
}

export function paySplit(x: Labeled[]) {
  const neg = negatives(x);
  let payOnly = 0, playOnly = 0, both = 0, none = 0;
  for (const { c } of neg) {
    const pay = c.complaints.some((k) => sideOf(k) === "pay");
    const play = c.complaints.some((k) => sideOf(k) === "play");
    if (pay && play) both++;
    else if (pay) payOnly++;
    else if (play) playOnly++;
    else none++;
  }
  return { payOnly, playOnly, both, none, payShare: ratio(payOnly + both, neg.length), playShare: ratio(playOnly + both, neg.length) };
}

/** Top reason among negative reviews with a quit signal. "other" is not a reason, so it is skipped. */
export function topQuitReason(x: Labeled[]) {
  const quit = quitters(x);
  const ranked = COMPLAINTS.filter((c) => c !== "other")
    .map((complaint) => ({ complaint, count: quit.filter((l) => l.c.complaints.includes(complaint)).length }))
    .sort((a, b) => b.count - a.count);
  if (!ranked[0]?.count) return null;
  return { ...ranked[0], share: ratio(ranked[0].count, quit.length) };
}

export const toQuote = ({ r, c }: Labeled): Quote => ({ id: r.id, text: r.text, evidence: c.evidence, score: r.score, date: r.date, version: r.version, platform: r.platform, quit: c.quit_signal });

/** Readable quotes first: mid-length, strong, recent. Fewer labels means the quote is about this complaint. */
export function pickQuotes(x: Labeled[], complaint: Complaint, n: number, quitOnly = true): Quote[] {
  const score = ({ r, c }: Labeled) =>
    (r.text.length >= 50 && r.text.length <= 280 ? 4 : r.text.length <= 450 ? 1 : -3) + c.intensity - c.complaints.length + (c.evidence ? 1 : 0);
  return negatives(x)
    .filter((l) => l.c.complaints.includes(complaint) && (!quitOnly || l.c.quit_signal))
    .sort((a, b) => score(b) - score(a) || b.r.date.localeCompare(a.r.date))
    .slice(0, n)
    .map(toQuote);
}

export function compareVersions(a: string, b: string) {
  const pa = a.split(/\D+/).filter(Boolean).map(Number);
  const pb = b.split(/\D+/).filter(Boolean).map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d;
  }
  return a.localeCompare(b);
}

/** Merge any group with fewer than MIN_NEGATIVES negatives into its smaller neighbour, smallest first. */
export function mergeSmall<T extends { neg: unknown[]; keys: string[] }>(groups: T[]): { neg: T["neg"]; keys: string[] }[] {
  const g: { neg: T["neg"]; keys: string[] }[] = groups.map((x) => ({ neg: x.neg, keys: x.keys }));
  while (g.length > 1) {
    let i = 0;
    for (let k = 1; k < g.length; k++) if (g[k].neg.length < g[i].neg.length) i = k;
    if (g[i].neg.length >= MIN_NEGATIVES) break;
    const j = i === 0 ? 1 : i === g.length - 1 ? i - 1 : g[i - 1].neg.length <= g[i + 1].neg.length ? i - 1 : i + 1;
    const lo = Math.min(i, j);
    g.splice(lo, 2, { neg: [...g[lo].neg, ...g[lo + 1].neg], keys: [...g[lo].keys, ...g[lo + 1].keys] });
  }
  return g;
}

export function buildTimeline(x: Labeled[], kind: "version" | "month"): Timeline | null {
  const usable = kind === "version" ? x.filter((l) => l.r.version) : x;
  const keyOf = (l: Labeled) => (kind === "version" ? l.r.version! : l.r.date.slice(0, 7));
  const all = new Map<string, Labeled[]>();
  for (const l of usable) all.set(keyOf(l), [...(all.get(keyOf(l)) ?? []), l]);
  const keys = [...all.keys()].filter((k) => kind === "month" || all.get(k)!.length >= MIN_VERSION_REVIEWS).sort(kind === "version" ? compareVersions : undefined);
  const merged = mergeSmall(keys.map((k) => ({ keys: [k], neg: negatives(all.get(k)!) })));
  if (!merged.length) return null;
  const points = merged.map(({ neg, keys: ks }): TimelinePoint => {
    const list = neg as Labeled[];
    const counts: TimelinePoint["counts"] = {};
    const shares: TimelinePoint["shares"] = {};
    for (const c of COMPLAINTS) {
      const n = list.filter((l) => l.c.complaints.includes(c)).length;
      counts[c] = n;
      shares[c] = ratio(n, list.length);
    }
    const dates = ks.flatMap((k) => all.get(k)!.map((l) => l.r.date)).sort();
    const pre = kind === "version" ? "v" : "";
    return {
      key: ks.join("|"),
      label: ks.length > 1 ? `${pre}${ks[0]}–${ks.at(-1)}` : pre + ks[0],
      versions: ks,
      firstSeen: dates[0],
      negatives: list.length,
      lowConfidence: list.length < LOW_CONFIDENCE,
      counts,
      shares,
    };
  });
  return { kind, points };
}

function zDrop(p1: number, n1: number, p2: number, n2: number) {
  const p = (p1 * n1 + p2 * n2) / (n1 + n2);
  const se = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2));
  return se ? (p1 - p2) / se : 0;
}

/** Is share `a` clearly above share `b`? The same bar is used for drops and for rises. */
const clearlyHigher = (a: number, na: number, b: number, nb: number) => a - b >= CLEAR_DROP_ABS && (a - b) / a >= CLEAR_DROP_REL && zDrop(a, na, b, nb) >= 1.64;

export type Trend = { complaint: Complaint; from: number; to: number; direction: "down" | "up" | "flat" };
/** Latest version against the highest share before it. Null when there are too few reviews to compare. */
export function trendOf(t: Timeline | null, complaint: Complaint): Trend | null {
  const pts = (t?.points ?? []).filter((p) => p.negatives >= MIN_NEGATIVES);
  if (pts.length < 2) return null;
  const s = (p: TimelinePoint) => p.shares[complaint] ?? 0;
  const last = pts.at(-1)!;
  const peak = pts.slice(0, -1).reduce((a, b) => (s(b) > s(a) ? b : a));
  const from = s(peak), to = s(last);
  const direction = clearlyHigher(from, peak.negatives, to, last.negatives) ? "down" : clearlyHigher(to, last.negatives, from, peak.negatives) ? "up" : "flat";
  return { complaint, from, to, direction };
}

export type Reason = { complaint: Complaint; side: PainPoint["side"]; share: number };
/** Reasons ranked only by reviews with a quit signal, so the first one is always the report's top reason. */
export function quitReasons(r: Pick<Report, "pain" | "counts" | "top">): Reason[] {
  const first = (p: PainPoint) => Number(p.complaint === r.top?.complaint);
  return r.pain
    .filter((p) => p.complaint !== "other" && p.quitCount > 0)
    .sort((a, b) => b.quitCount - a.quitCount || first(b) - first(a) || b.count - a.count)
    .map((p) => ({ complaint: p.complaint, side: p.side, share: ratio(p.quitCount, r.counts.quit) }));
}

/**
 * Status of one complaint across versions.
 * peak = highest share before the latest point; baseline = median share before the peak.
 * A "clear" drop needs a 30% relative fall, 5 points absolute, and z >= 1.64.
 */
export function statusOf(t: Timeline | null, c: Complaint): Omit<Badge, "complaint" | "explanation"> {
  const pts = (t?.points ?? []).filter((p) => p.negatives >= MIN_NEGATIVES);
  if (pts.length < 2) return { status: "insufficient", peak: null, latest: null, baseline: null };
  const s = (p: TimelinePoint) => p.shares[c] ?? 0;
  const last = pts.at(-1)!;
  let pi = 0;
  for (let i = 1; i < pts.length - 1; i++) if (s(pts[i]) > s(pts[pi])) pi = i;
  const peak = pts[pi];
  const before = pts.slice(0, pi).map(s).sort((a, b) => a - b);
  const mid = before.length >> 1;
  const baseline = before.length ? (before.length % 2 ? before[mid] : (before[mid - 1] + before[mid]) / 2) : null;
  const clear = (p: TimelinePoint) => clearlyHigher(s(peak), peak.negatives, s(p), p.negatives);
  const back = (p: TimelinePoint) => baseline !== null && s(p) <= baseline + BASELINE_TOLERANCE;
  const tail = pts.slice(pi + 1).slice(-2);
  let status: Badge["status"] = "open";
  if (s(peak) > 0 && clear(last)) status = tail.length === 2 && tail.every((p) => back(p) && clear(p)) ? "resolved" : "partly";
  return { status, peak: { label: peak.label, share: s(peak) }, latest: { label: last.label, share: s(last) }, baseline };
}
