/**
 * npm run seed -- fetch            download reviews for the library (free)
 * npm run seed -- icons            refresh only the game icons (free)
 * npm run seed -- preview          build keyword-rule reports (free, marked as preview)
 * npm run seed -- estimate         token and cost estimate for the AI run (free)
 * npm run seed -- ai --yes         label reviews with the Anthropic Batch API and write one test idea per game (PAID)
 * npm run seed -- judge --yes      check a sample of the AI labels with a stronger model (PAID, optional)
 * npm run seed -- leaving --yes    check every review marked as leaving with a stronger model (PAID)
 * npm run seed -- plan --yes       write what to do for each game that has no plan yet, --again to rewrite (PAID)
 * Add --games=id,id to any command to limit it.
 */
import Anthropic from "@anthropic-ai/sdk";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { anthropic, logUsage, MODELS } from "../src/lib/ai/client";
import { agreement, BATCH, chunk, classifyParams, classifyWithAi, GUIDE, judgeSample, readRows } from "../src/lib/ai/classify";
import { applyLeaving, LEAVING_GUIDE, leavingParams, needsLeavingCheck, readLeaving } from "../src/lib/ai/leaving";
import { writePlan } from "../src/lib/ai/plan";
import { join } from "../src/lib/aggregate";
import { buildReport } from "../src/lib/report";
import { classifyByRules } from "../src/lib/rules";
import { SEED_GAMES } from "../src/lib/seed-games";
import { storage } from "../src/lib/storage";
import { fetchAppStoreReviews, fetchPlayReviews, getApp } from "../src/lib/stores";
import type { Classification, Review } from "../src/lib/types";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const [cmd, ...args] = process.argv.slice(2);
const only = args.find((a) => a.startsWith("--games="))?.slice(8).split(",");
const games = SEED_GAMES.filter((g) => !only || only.includes(g.id));
const PLAY_N = 1600;
const APPLE_N = 400;
const JUDGE_N = 1000;
type Role = "classify" | "judge" | "leaving";
const db = storage();

/** Library icons are kept in the project: Google's image host rejects bursts of requests with 429. */
async function saveIcon(id: string, url: string) {
  const r = await fetch(url);
  if (!r.ok) return url;
  mkdirSync("public/icons", { recursive: true });
  writeFileSync(`public/icons/${id}.png`, Buffer.from(await r.arrayBuffer()));
  return `/icons/${id}.png`;
}

async function fetchIcons() {
  for (const g of games) {
    const game = await db.game(g.id);
    if (!game) continue;
    const icon = await saveIcon(g.id, (await getApp("play", g.playId)).icon);
    await db.saveGame({ ...game, icon });
    console.log(`${g.id}: ${icon}`);
  }
}

async function fetchAll() {
  for (const g of games) {
    try {
      const app = await getApp("play", g.playId);
      await db.saveGame({ id: g.id, name: app.name, publisher: app.publisher, icon: await saveIcon(g.id, app.icon), playId: g.playId, appStoreId: g.appStoreId, rating: app.rating, ratingsCount: app.ratingsCount, group: g.group, tags: g.tags });
      const play = await fetchPlayReviews(g.id, g.playId, PLAY_N);
      const apple = await fetchAppStoreReviews(g.id, g.appStoreId, APPLE_N).catch((e) => (console.warn(`  ${g.id}: App Store failed, ${e.message}`), [] as Review[]));
      await db.saveReviews(g.id, [...play, ...apple]);
      console.log(`${g.id}: ${app.name} | play ${play.length}, app store ${apple.length}`);
    } catch (e) {
      console.error(`${g.id}: FAILED ${(e as Error).message}`);
    }
  }
}

async function preview() {
  for (const g of games) {
    if ((await db.report(g.id))?.engine === "ai") {
      console.log(`${g.id}: already has an AI report, skipped`);
      continue;
    }
    const reviews = await db.reviews(g.id);
    if (!reviews.length) continue;
    const cls = reviews.map(classifyByRules);
    await db.saveClassifications(g.id, cls);
    const r = buildReport(g.id, reviews, cls, { engine: "rules" });
    await db.saveReport(r);
    console.log(`${g.id}: ${r.counts.reviews} reviews, ${r.counts.negative} negative, ${r.counts.quit} quit | ${r.top?.complaint} ${Math.round((r.top?.share ?? 0) * 100)}% | versions ${r.timelines.play?.points.length}, months ${r.timelines.appstore?.points.length} | ${r.badges.map((b) => `${b.complaint}:${b.status}`).join(" ")}`);
  }
}

async function estimate() {
  let chars = 0, n = 0, gamesN = 0;
  for (const g of games) {
    const r = await unlabeled(g.id);
    if (!r.length) continue;
    gamesN++;
    n += r.length;
    chars += r.reduce((s, x) => s + Math.min(2000, x.text.length) + 30, 0);
  }
  // About 3.5 characters per token, and 45 to 90 output tokens per labeled review.
  const inTok = chars / 3.5 + (n / BATCH) * (GUIDE.length / 3.5 + 400);
  const labels = (o: number) => (inTok * 0.1 + n * o * 0.5) / 2e6;
  const ideas = (o: number) => (gamesN * (2_000 * 2 + o * 10)) / 1e6;
  const j = Math.min(JUDGE_N, n);
  const judge = (o: number) => (((inTok * j) / (n || 1)) * 2 + j * o * 10) / 2e6;
  const range = (a: number, b: number) => `$${a.toFixed(2)} to $${b.toFixed(2)}`;
  console.log(`${gamesN} games, ${n} reviews without AI labels`);
  console.log(`ai:    ${range(labels(45) + ideas(500), labels(90) + ideas(2000))} (labels at batch price, one test idea per game)`);
  console.log(`judge: ${range(judge(55), judge(150))} (optional, ${j} reviews)`);
  console.log("Rough numbers, based on text length. Real usage is written to the usage log.");
}

async function unlabeled(id: string) {
  const done = new Set((await db.classifications(id)).filter((c) => c.engine === "ai").map((c) => c.reviewId));
  return (await db.reviews(id)).filter((r) => !done.has(r.id));
}

type Sent = { gameId: string; ids: string[] };
type Pending = { batch: string; requests: Record<string, Sent> };
const pendingFile = (role: Role) => `data/runtime/batch-${role}.json`;

/**
 * Sends one batch and waits for it. The batch id is kept on disk until its results are saved,
 * so a run that was stopped picks up the same batch instead of paying for a new one.
 */
async function runBatch<T>(role: Role, sets: { gameId: string; reviews: Review[] }[], params: (r: Review[]) => Anthropic.MessageCreateParamsNonStreaming, read: (m: Anthropic.Message, r: Review[]) => T[], save: (gameId: string, rows: T[]) => Promise<void>) {
  const c = anthropic();
  const file = pendingFile(role);
  let p: Pending;
  if (existsSync(file)) {
    p = JSON.parse(readFileSync(file, "utf8")) as Pending;
    console.log(`${role}: continuing batch ${p.batch}`);
  } else {
    const parts = sets.flatMap((s) => chunk(s.reviews, BATCH).map((reviews) => ({ gameId: s.gameId, reviews })));
    if (!parts.length) return;
    const batch = await c.messages.batches.create({ requests: parts.map((r, i) => ({ custom_id: `r${i}`, params: params(r.reviews) })) });
    p = { batch: batch.id, requests: Object.fromEntries(parts.map((r, i) => [`r${i}`, { gameId: r.gameId, ids: r.reviews.map((x) => x.id) }])) };
    mkdirSync("data/runtime", { recursive: true });
    writeFileSync(file, JSON.stringify(p));
    console.log(`${role}: batch ${batch.id}, ${parts.length} requests`);
  }
  for (;;) {
    // A dropped connection while waiting is not a failure: the batch keeps running on the server.
    const b = await c.messages.batches.retrieve(p.batch).catch((e) => {
      if (e instanceof Anthropic.APIConnectionError) return null;
      throw e;
    });
    if (b?.processing_status === "ended") break;
    console.log(b ? `  ${role}: ${b.request_counts.processing} still processing` : `  ${role}: no connection, trying again`);
    await new Promise((r) => setTimeout(r, 30_000));
  }
  const texts = new Map<string, Map<string, Review>>();
  for (const id of new Set(Object.values(p.requests).map((r) => r.gameId))) texts.set(id, new Map((await db.reviews(id)).map((r) => [r.id, r])));
  const out = new Map<string, T[]>();
  let failed = 0;
  for await (const res of await c.messages.batches.results(p.batch)) {
    const q = p.requests[res.custom_id];
    if (res.result.type !== "succeeded") {
      failed++;
      continue;
    }
    await logUsage(role, MODELS[role], res.result.message.usage, { gameId: q.gameId, batch: true });
    const rows = read(res.result.message, q.ids.map((id) => texts.get(q.gameId)!.get(id)!));
    out.set(q.gameId, [...(out.get(q.gameId) ?? []), ...rows]);
  }
  for (const [id, v] of out) await save(id, v);
  rmSync(file);
  if (failed) console.warn(`${role}: ${failed} of ${Object.keys(p.requests).length} requests failed`);
}

const paid = () => {
  if (args.includes("--yes")) return true;
  console.log("This command costs money. Run it again with --yes to start.");
  return false;
};

async function ai() {
  await estimate();
  if (!paid()) return;
  const sets = async () => Promise.all(games.map(async (g) => ({ gameId: g.id, reviews: await unlabeled(g.id) })));
  await runBatch("classify", await sets(), (r) => classifyParams(r, "classify"), (m, r) => readRows(m, r).ok, (id, c) => db.saveClassifications(id, c));
  // Rows the model skipped get one more try. If much is missing something is wrong, so stop instead of paying again.
  const left = await sets();
  const missing = left.reduce((s, x) => s + x.reviews.length, 0);
  const total = (await Promise.all(games.map((g) => db.reviews(g.id)))).reduce((s, r) => s + r.length, 0);
  if (missing > total * 0.05) throw new Error(`${missing} of ${total} reviews have no AI label. Nothing more was sent. Run the command again to label the rest.`);
  for (const s of left) if (s.reviews.length) await db.saveClassifications(s.gameId, await classifyWithAi(s.reviews, s.gameId));
  await reports();
}

/** Rebuilds the AI reports (free). Plans are kept and written separately. */
async function reports() {
  for (const g of games) {
    try {
      const reviews = await db.reviews(g.id);
      const cls = (await db.classifications(g.id)).filter((c) => c.engine === "ai");
      const game = await db.game(g.id);
      if (!cls.length || !game) continue;
      const old = await db.report(g.id);
      const r = buildReport(g.id, reviews, cls, { engine: "ai", aiIdea: old?.aiIdea, plan: old?.plan });
      await db.saveReport(r);
      console.log(`${g.id}: AI report saved | ${r.counts.quit} quit | ${r.top?.complaint} ${Math.round((r.top?.share ?? 0) * 100)}%`);
    } catch (e) {
      console.error(`${g.id}: FAILED ${(e as Error).message}`);
    }
  }
}

/** A stronger model labels a random sample again. The result shows how far the labels can be trusted. */
async function judge() {
  await estimate();
  if (!paid()) return;
  const labels: Classification[] = [], pairs: { gameId: string; r: Review }[] = [];
  for (const g of games) {
    const cls = (await db.classifications(g.id)).filter((c) => c.engine === "ai");
    labels.push(...cls);
    pairs.push(...join(await db.reviews(g.id), cls).map(({ r }) => ({ gameId: g.id, r })));
  }
  if (!pairs.length) return console.log("There are no AI labels to check yet. Run the ai command first.");
  const sample = judgeSample(pairs.map((x) => x.r), JUDGE_N);
  const sets = games.map((g) => ({ gameId: g.id, reviews: sample.filter((r) => r.gameId === g.id) }));
  const judged: Classification[] = [];
  await runBatch("judge", sets, (r) => classifyParams(r, "judge"), (m, r) => readRows(m, r).ok, async (_, c) => void judged.push(...c));
  const result = agreement(labels, judged);
  if (!result) return;
  writeFileSync("data/judge.json", JSON.stringify({ at: new Date().toISOString(), ...result }, null, 2));
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  console.log(`Agreement on ${result.n} reviews: leaving ${pct(result.quit)}, feeling ${pct(result.sentiment)}, complaints ${pct(result.complaints)}. Saved to data/judge.json`);
}

/** A stronger model reads every review marked as leaving and takes the mark away where the player does not say so. */
async function leaving() {
  const sets = await Promise.all(games.map(async (g) => {
    const ids = new Set((await db.classifications(g.id)).filter(needsLeavingCheck).map((c) => c.reviewId));
    return { gameId: g.id, reviews: (await db.reviews(g.id)).filter((r) => ids.has(r.id)) };
  }));
  const parts = sets.flatMap((s) => chunk(s.reviews, BATCH));
  const n = parts.flat().length;
  if (!n && !existsSync(pendingFile("leaving"))) {
    console.log("Every review marked as leaving was already checked.");
    return;
  }
  const inTok = (parts.flat().reduce((s, r) => s + Math.min(4000, r.text.length) + 30, 0) + parts.length * (LEAVING_GUIDE.length + 800)) / 3.5;
  const usd = (o: number) => ((inTok * 2 + n * o * 10) / 2e6).toFixed(2);
  console.log(`${n} reviews marked as leaving, ${parts.length} requests: $${usd(15)} to $${usd(80)}`);
  if (!paid()) return;
  let removed = 0, checked = 0;
  await runBatch("leaving", sets, leavingParams, (m, r) => [...readLeaving(m, r)], async (id, rows) => {
    const changed = applyLeaving(await db.classifications(id), new Map(rows));
    checked += changed.length;
    removed += changed.filter((c) => !c.quit_signal).length;
    await db.saveClassifications(id, changed);
  });
  console.log(`Checked ${checked}, kept ${checked - removed}, removed ${removed}`);
  await reports();
}

async function plan() {
  const todo = [];
  for (const g of (await db.games()).filter((x) => !only || only.includes(x.id))) {
    const r = await db.report(g.id);
    if (r?.engine === "ai" && (!r.plan || args.includes("--again"))) todo.push({ g, r });
  }
  console.log(`${todo.length} games to write a plan for`);
  if (!todo.length || !paid()) return;
  for (const { g, r } of todo) {
    try {
      const p = await writePlan(g.name, r, join(await db.reviews(g.id), await db.classifications(g.id)));
      if (p) await db.saveReport({ ...r, builtAt: p.at, plan: p });
      console.log(`${g.id}: ${p ? p.actions.map((a) => `${a.title.en} (${a.proof.length})`).join(" | ") : "no usable plan, the simpler idea stays"}`);
    } catch (e) {
      console.error(`${g.id}: FAILED ${(e as Error).message}`);
    }
  }
}

const run = { plan, fetch: fetchAll, icons: fetchIcons, preview, estimate, ai, judge, leaving }[cmd ?? ""];
if (!run) {
  console.log("Use: npm run seed -- fetch | icons | preview | estimate | ai | judge | leaving | plan");
  process.exit(1);
}
run().catch((e) => {
  console.error(e);
  process.exit(1);
});
