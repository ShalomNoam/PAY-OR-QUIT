import { storage } from "./storage";
import type { LibraryCard, Report } from "./types";

export async function library(): Promise<{ cards: LibraryCard[]; reports: Report[] }> {
  const [games, reports] = await Promise.all([storage().games(), storage().reports()]);
  const by = new Map(reports.map((r) => [r.gameId, r]));
  const cards = games.flatMap((game): LibraryCard[] => {
    const r = by.get(game.id);
    if (!r) return [];
    return [{ game, top: r.top?.complaint ?? null, topShare: r.top?.share ?? 0, payShare: r.split.payShare, playShare: r.split.playShare, reviews: r.counts.reviews, quit: r.counts.quit, engine: r.engine }];
  });
  return { cards, reports };
}
