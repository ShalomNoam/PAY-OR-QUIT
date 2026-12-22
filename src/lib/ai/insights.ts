import type { Report } from "../types";

const pct = (x: number) => Math.round(x * 100);

type Facts = Pick<Report, "top" | "split" | "pain" | "badges" | "counts">;
/** The only numbers the model sees. Percentages are already rounded the way the UI shows them. */
export function factsFor(r: Facts) {
  return {
    reviews: r.counts.reviews,
    negative: r.counts.negative,
    leaving: r.counts.quit,
    top_quit_reason: r.top && { complaint: r.top.complaint, percent_of_leaving: pct(r.top.share) },
    percent_of_negative_about_money: pct(r.split.payShare),
    percent_of_negative_about_gameplay: pct(r.split.playShare),
    complaints: r.pain.slice(0, 8).map((p) => ({ complaint: p.complaint, percent_of_negative: pct(p.share), percent_of_leaving: pct(r.counts.quit ? p.quitCount / r.counts.quit : 0) })),
    badges: r.badges.map((b) => ({
      complaint: b.complaint,
      status: b.status,
      peak: b.peak && { version: b.peak.label, percent: pct(b.peak.share) },
      latest: b.latest && { version: b.latest.label, percent: pct(b.latest.share) },
      earlier_baseline_percent: b.baseline === null ? null : pct(b.baseline),
    })),
  };
}
