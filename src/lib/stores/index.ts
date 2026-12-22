import gplayModule from "google-play-scraper";
import type { Game, Platform, Review } from "../types";

/* eslint-disable @typescript-eslint/no-explicit-any */
const gplay: any = (gplayModule as any).default ?? gplayModule;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** One queue per store host: at most one request every `gap` ms. */
const nextSlot: Record<string, number> = {};
async function throttle(host: string, gap: number) {
  const now = Date.now();
  const at = Math.max(now, nextSlot[host] ?? 0);
  nextSlot[host] = at + gap;
  if (at > now) await sleep(at - now);
}

/** Google Play serves icons at any size through this suffix. */
const small = (url: string) => `${url.replace(/=[^/]*$/, "")}=s256`;

export class StoreError extends Error {}

async function withRetry<T>(host: string, fn: () => Promise<T>, tries = 3): Promise<T> {
  let last: unknown;
  for (let i = 0; i < tries; i++) {
    await throttle(host, 250);
    try {
      return await fn();
    } catch (e) {
      last = e;
      if (/not found|404/i.test(String(e))) break;
      await sleep(500 * 2 ** i + Math.random() * 250);
    }
  }
  throw new StoreError(last instanceof Error ? last.message : String(last));
}

async function getJson(url: string): Promise<any> {
  return withRetry("apple", async () => {
    const r = await fetch(url, { signal: AbortSignal.timeout(10_000), cache: "no-store" });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  });
}

export type StoreApp = { platform: Platform; storeId: string; name: string; publisher: string; icon: string; rating: number | null; ratingsCount: number | null; isGame: boolean };

export async function getApp(platform: Platform, storeId: string): Promise<StoreApp> {
  if (platform === "play") {
    const a = await withRetry("play", () => gplay.app({ appId: storeId, country: "us", lang: "en" }));
    const x = a as any;
    return { platform, storeId, name: x.title, publisher: x.developer, icon: small(x.icon), rating: x.score ?? null, ratingsCount: x.ratings ?? null, isGame: String(x.genreId ?? "").startsWith("GAME") };
  }
  const j = await getJson(`https://itunes.apple.com/lookup?id=${encodeURIComponent(storeId)}&country=us`);
  const x = j.results?.[0];
  if (!x) throw new StoreError("App not found");
  return fromItunes(x);
}

const fromItunes = (x: any): StoreApp => ({
  platform: "appstore",
  storeId: String(x.trackId),
  name: x.trackName,
  publisher: x.artistName,
  icon: x.artworkUrl512 ?? x.artworkUrl100,
  rating: x.averageUserRating ?? null,
  ratingsCount: x.userRatingCount ?? null,
  isGame: x.primaryGenreName === "Games" || (x.genres ?? []).includes("Games"),
});

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export async function searchStores(term: string): Promise<{ results: StoreApp[]; failed: Platform[] }> {
  const failed: Platform[] = [];
  const [play, apple] = await Promise.all([
    withRetry("play", () => gplay.search({ term, num: 6, country: "us", lang: "en" }) as Promise<any[]>, 2)
      .then((r) => r.map((x): StoreApp => ({ platform: "play", storeId: x.appId, name: x.title, publisher: x.developer, icon: small(x.icon), rating: x.score ?? null, ratingsCount: null, isGame: true })))
      .catch(() => (failed.push("play"), [] as StoreApp[])),
    getJson(`https://itunes.apple.com/search?entity=software&country=us&limit=6&term=${encodeURIComponent(term)}`)
      .then((j) => (j.results ?? []).map(fromItunes).filter((a: StoreApp) => a.isGame) as StoreApp[])
      .catch(() => (failed.push("appstore"), [] as StoreApp[])),
  ]);
  const seen = new Set(play.map((p) => norm(p.name)));
  return { results: [...play, ...apple.filter((a) => !seen.has(norm(a.name)))].slice(0, 8), failed };
}

/** User names and avatars are dropped here on purpose: they are never stored. */
export async function fetchPlayReviews(gameId: string, appId: string, limit: number, onPage?: (n: number) => void): Promise<Review[]> {
  const out = new Map<string, Review>();
  let token: string | undefined;
  while (out.size < limit) {
    const r: any = await withRetry("play", () =>
      gplay.reviews({ appId, sort: gplay.sort.NEWEST, num: 150, paginate: true, nextPaginationToken: token, country: "us", lang: "en" }),
    );
    for (const x of r.data) {
      if (!x.text) continue;
      out.set(x.id, { id: `p_${x.id}`, gameId, platform: "play", date: new Date(x.date).toISOString(), score: x.score, text: x.text.trim(), version: x.version ?? null });
    }
    onPage?.(Math.min(out.size, limit));
    token = r.nextPaginationToken;
    if (!token || !r.data.length) break;
  }
  return [...out.values()].slice(0, limit);
}

export async function fetchAppStoreReviews(gameId: string, trackId: string, limit: number, onPage?: (n: number) => void): Promise<Review[]> {
  const out = new Map<string, Review>();
  for (let page = 1; page <= 10 && out.size < limit; page++) {
    let j: any;
    try {
      j = await getJson(`https://itunes.apple.com/us/rss/customerreviews/page=${page}/id=${encodeURIComponent(trackId)}/sortby=mostrecent/json`);
    } catch (e) {
      if (out.size) break;
      throw e;
    }
    const raw = j.feed?.entry;
    const entries: any[] = Array.isArray(raw) ? raw : raw ? [raw] : [];
    for (const x of entries) {
      if (!x["im:rating"]) continue;
      const title = x.title?.label?.trim() ?? "";
      const body = x.content?.label?.trim() ?? "";
      const id = `a_${x.id.label}`;
      out.set(id, { id, gameId, platform: "appstore", date: new Date(x.updated.label).toISOString(), score: Number(x["im:rating"].label), text: title && !body.startsWith(title) ? `${title}. ${body}` : body, version: x["im:version"]?.label ?? null });
    }
    onPage?.(Math.min(out.size, limit));
    if (entries.length < 2) break;
  }
  return [...out.values()].slice(0, limit);
}

export async function fetchLatest(game: Game, n: number): Promise<Review[]> {
  return game.playId ? fetchPlayReviews(game.id, game.playId, n) : fetchAppStoreReviews(game.id, game.appStoreId!, n);
}
