import { join, quitReasons, quitters } from "./aggregate";
import { storage } from "./storage";
import type { Complaint, Report } from "./types";

/** One review from a player who says they are leaving. `reason` is its single main reason. */
export type Voice = { id: string; text: string; score: number; date: string; reason: Complaint | null };

const cache = new Map<string, { at: string; voices: Voice[] }>();

/**
 * A review can name several complaints. Its main reason is the one ranked highest for that game,
 * so the group of the top reason always has exactly the reviews counted in the report.
 */
export async function voicesOf(report: Report): Promise<Voice[]> {
  const hit = cache.get(report.gameId);
  if (hit?.at === report.builtAt) return hit.voices;
  const db = storage();
  const [reviews, cls] = await Promise.all([db.reviews(report.gameId), db.classifications(report.gameId)]);
  const rank = quitReasons(report).map((r) => r.complaint);
  const voices = quitters(join(reviews, cls))
    .map(({ r, c }): Voice => ({ id: r.id, text: r.text, score: r.score, date: r.date, reason: rank.find((x) => c.complaints.includes(x)) ?? null }))
    .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  cache.set(report.gameId, { at: report.builtAt, voices });
  return voices;
}
