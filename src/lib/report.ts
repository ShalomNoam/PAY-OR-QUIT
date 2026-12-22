import { buildTimeline, join, negatives, painMap, paySplit, pickQuotes, quitters, statusOf, topQuitReason } from "./aggregate";
import { ideaTemplate } from "./templates";
import type { Classification, Engine, Idea, Plan, Report, Review } from "./types";

type Extra = { engine: Engine; aiIdea?: Idea | null; plan?: Plan | null; lastScanAt?: string | null };

/** Every number in a report is computed here, from stored labeled reviews. */
export function buildReport(gameId: string, reviews: Review[], cls: Classification[], extra: Extra): Report {
  const x = join(reviews, cls);
  const dates = x.map((l) => l.r.date).sort();
  const pain = painMap(x);
  const t = topQuitReason(x);
  const timelines = {
    play: buildTimeline(x.filter((l) => l.r.platform === "play"), "version"),
    appstore: buildTimeline(x.filter((l) => l.r.platform === "appstore"), "month"),
  };
  const main = (timelines.play?.points.length ?? 0) >= 2 ? timelines.play : timelines.appstore;
  const aiIdea = extra.aiIdea ?? null;
  return {
    gameId,
    engine: extra.engine,
    builtAt: new Date().toISOString(),
    lastScanAt: extra.lastScanAt ?? null,
    counts: {
      reviews: x.length,
      negative: negatives(x).length,
      quit: quitters(x).length,
      play: x.filter((l) => l.r.platform === "play").length,
      appstore: x.filter((l) => l.r.platform === "appstore").length,
    },
    dateRange: { from: dates[0] ?? "", to: dates.at(-1) ?? "" },
    top: t && { ...t, quotes: pickQuotes(x, t.complaint, 3) },
    split: paySplit(x),
    pain,
    timelines,
    badges: pain.filter((p) => p.complaint !== "other").slice(0, 3).map((p) => ({ complaint: p.complaint, ...statusOf(main, p.complaint) })),
    idea: t && (aiIdea?.complaint === t.complaint ? aiIdea : ideaTemplate(t.complaint)),
    aiIdea,
    plan: extra.plan ?? null,
  };
}
