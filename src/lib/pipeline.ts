import { join, negatives, painMap, quitters, sampleMix } from "./aggregate";
import { aiEnabled } from "./ai/client";
import { classifyWithAi } from "./ai/classify";
import { planReviews, writePlan } from "./ai/plan";
import { AppError } from "./errors";
import { canSave } from "./features";
import type { GameView } from "./game-view";
import { buildReport } from "./report";
import { classifyByRules } from "./rules";
import type { Send } from "./sse";
import { storage } from "./storage";
import { fetchAppStoreReviews, fetchLatest, fetchPlayReviews, getApp, StoreError } from "./stores";
import { voicesIn } from "./voices";
import type { Classification, Engine, Game, Platform, Report, Review, Scan } from "./types";

export const SCAN_SIZE = 100;
export const QUICK_SIZE = 400;

async function label(reviews: Review[], engine: Engine, gameId: string, onDone?: (n: number) => void): Promise<Classification[]> {
  return engine === "ai" ? classifyWithAi(reviews, gameId, onDone) : reviews.map(classifyByRules);
}

/** Compares the latest reviews with everything older. Several complaints are compared at once, so "notable" needs z = 2.58, 5 points and 30 negatives. */
export function compareScan(gameId: string, latest: Review[], older: Review[], cls: Classification[], fresh: number): Scan {
  const a = join(older, cls), b = join(latest, cls);
  const na = negatives(a).length, nb = negatives(b).length;
  const pa = painMap(a), pb = painMap(b);
  const share = (p: typeof pa, c: string) => p.find((x) => x.complaint === c);
  const order = [...new Set([...pb, ...pa].filter((p) => p.complaint !== "other").map((p) => p.complaint))];
  const deltas = order
    .map((complaint) => {
      const before = share(pa, complaint)?.share ?? 0;
      const after = share(pb, complaint)?.share ?? 0;
      const p = (before * na + after * nb) / (na + nb || 1);
      const se = Math.sqrt(p * (1 - p) * (1 / (na || 1) + 1 / (nb || 1)));
      return { complaint, before, after, afterCount: share(pb, complaint)?.count ?? 0, notable: Math.abs(after - before) >= 0.05 && se > 0 && nb >= 30 && Math.abs(after - before) / se >= 2.58 };
    })
    .sort((x, y) => Number(y.notable) - Number(x.notable) || Math.max(y.after, y.before) - Math.max(x.after, x.before))
    .slice(0, 5);
  return {
    id: crypto.randomUUID(),
    gameId,
    at: new Date().toISOString(),
    fetched: latest.length,
    fresh,
    negatives: nb,
    quitBefore: na ? quitters(a).length / na : 0,
    quitAfter: nb ? quitters(b).length / nb : 0,
    deltas,
  };
}

/** Labels of new reviews this server cannot save, kept while it runs so a second scan does not pay for them again. */
const unsaved = new Map<string, Classification>();

export async function scanGame(gameId: string, send: Send) {
  const db = storage();
  const [game, report] = await Promise.all([db.game(gameId), db.report(gameId)]);
  if (!game || !report) throw new AppError("not_found", 404);
  if (report.engine === "ai" && !aiEnabled()) throw new AppError("ai_unavailable", 503);

  send("step", { step: "fetch" });
  const [latest, stored, oldCls] = await Promise.all([
    fetchLatest(game, SCAN_SIZE).catch((e) => {
      if (e instanceof StoreError) throw new AppError("store", 502);
      throw e;
    }),
    db.reviews(gameId),
    db.classifications(gameId),
  ]);
  const known = new Set(stored.map((r) => r.id));
  const labeled = new Set(oldCls.filter((c) => c.engine === report.engine).map((c) => c.reviewId));
  const fresh = latest.filter((r) => !known.has(r.id));

  send("step", { step: "classify", count: fresh.length });
  const save = canSave(process.env);
  const unlabeled = latest.filter((r) => !labeled.has(r.id));
  const kept = unlabeled.flatMap((r) => unsaved.get(r.id) ?? []);
  const newCls = [...kept, ...(await label(unlabeled.filter((r) => !unsaved.has(r.id)), report.engine, gameId))];

  send("step", { step: "compare" });
  const cls = [...oldCls.filter((c) => c.engine === report.engine), ...newCls];
  const ids = new Set(latest.map((r) => r.id));
  const platform = latest[0]?.platform;
  const scan = compareScan(gameId, latest, stored.filter((r) => !ids.has(r.id) && r.platform === platform), cls, fresh.length);
  const next = buildReport(gameId, [...stored, ...fresh], cls, { engine: report.engine, aiIdea: report.aiIdea, plan: report.plan, lastScanAt: scan.at });
  if (!save) {
    // Nothing can be saved here, so the visitor gets the updated page itself.
    for (const c of newCls) unsaved.set(c.reviewId, c);
    // The plan was written before this scan, so who it was based on is counted from the saved reviews only.
    const mix = report.plan ? sampleMix(planReviews(join(stored, oldCls), report.plan.read)) : null;
    const view: GameView = { game, report: publicReport(next), voices: voicesIn(next, join([...stored, ...fresh], cls)), mix };
    return send("done", { scan, view: fresh.length ? view : null });
  }
  if (fresh.length) await db.saveReviews(gameId, fresh);
  if (newCls.length) await db.saveClassifications(gameId, newCls);
  await Promise.all([db.saveScan(scan), db.saveReport(next)]);
  send("done", { scan });
}

const slug = (p: Platform, id: string) => `${p === "play" ? "play" : "ios"}-${id.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`.slice(0, 80);

export async function findExisting(platform: Platform, storeId: string): Promise<Game | null> {
  const games = await storage().games();
  return games.find((g) => (platform === "play" ? g.playId === storeId : g.appStoreId === storeId)) ?? null;
}

/** `admit` runs the cost limits once we know the request is for a real, new game. */
export async function analyzeGame(platform: Platform, storeId: string, send: Send, admit: () => Promise<void>) {
  const db = storage();
  const existing = await findExisting(platform, storeId);
  if (existing && (await db.report(existing.id))) return send("done", { gameId: existing.id });

  send("step", { step: "fetch" });
  const storeFail = (e: unknown): never => {
    if (e instanceof StoreError) throw /not found|404/i.test(e.message) ? new AppError("not_found", 404) : new AppError("store_new", 502);
    throw e;
  };
  const app = await getApp(platform, storeId).catch(storeFail);
  if (!app.isGame) throw new AppError("not_game");
  await admit();
  const id = slug(platform, storeId);
  const progress = (n: number) => send("progress", { step: "fetch", done: n, total: QUICK_SIZE });
  const reviews = await (platform === "play" ? fetchPlayReviews(id, storeId, QUICK_SIZE, progress) : fetchAppStoreReviews(id, storeId, QUICK_SIZE, progress)).catch(storeFail);
  if (reviews.length < 30) throw new AppError("few_reviews");

  const engine: Engine = aiEnabled() ? "ai" : "rules";
  send("step", { step: "classify", count: reviews.length });
  const cls = await label(reviews, engine, id, (n) => send("progress", { step: "classify", done: n, total: reviews.length }));

  send("step", { step: "report" });
  // Same publisher as a Zynga game in the library, or Zynga in the name: Zynga. Every other game is a competitor.
  const ours = /zynga/i.test(app.publisher) || (await db.games()).some((g) => g.group === "zynga" && g.publisher === app.publisher);
  const game: Game = { id, name: app.name, publisher: app.publisher, icon: app.icon, playId: platform === "play" ? storeId : null, appStoreId: platform === "appstore" ? storeId : null, rating: app.rating, ratingsCount: app.ratingsCount, group: ours ? "zynga" : "competitor", tags: [] };
  let report: Report = buildReport(id, reviews, cls, { engine });
  if (engine === "ai") {
    // The labels are already paid for, so a failed extra step only means the hand-written idea is shown.
    const plan = await writePlan(app.name, report, join(reviews, cls)).catch((e) => (console.error(e), null));
    report = { ...report, plan };
  }
  if (!canSave(process.env)) {
    // Saving would last only as long as this one server, so the visitor gets the whole result instead.
    const x = join(reviews, cls);
    const view: GameView = { game, report: publicReport(report), voices: voicesIn(report, x), mix: report.plan ? sampleMix(planReviews(x, report.plan.read)) : null };
    return send("done", { gameId: id, view });
  }
  await db.saveGame(game);
  await db.saveReviews(id, reviews);
  await db.saveClassifications(id, cls);
  await db.saveReport(report);
  send("done", { gameId: id });
}

/** Drops fields the browser has no use for. */
export function publicReport(r: Report): Report {
  return { ...r, aiIdea: null };
}
