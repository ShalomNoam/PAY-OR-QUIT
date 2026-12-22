import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Classification, Game, Report, Review, Scan } from "../types";
import type { Storage } from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */
const PAGE = 1000;

export function supabaseStorage(url: string, key: string): Storage {
  const db: SupabaseClient<any, any, any> = createClient(url, key, { auth: { persistSession: false } });
  const ok = <T>(r: { data: T; error: { message: string } | null }): T => {
    if (r.error) throw new Error(`Supabase: ${r.error.message}`);
    return r.data;
  };
  async function all(table: string, cols: string, gameId: string, order: string): Promise<any[]> {
    const out: any[] = [];
    for (let from = 0; ; from += PAGE) {
      const rows = ok(await db.from(table).select(cols).eq("game_id", gameId).order(order).range(from, from + PAGE - 1)) as any[];
      out.push(...rows);
      if (rows.length < PAGE) return out;
    }
  }
  async function upsert(table: string, rows: any[], onConflict?: string) {
    for (let i = 0; i < rows.length; i += 500) ok(await db.from(table).upsert(rows.slice(i, i + 500), onConflict ? { onConflict } : undefined));
  }
  const data = (r: any) => r?.data ?? null;
  return {
    kind: "supabase",
    games: async () => (ok(await db.from("games").select("data").order("created_at")) as any[]).map(data) as Game[],
    game: async (id) => data(ok(await db.from("games").select("data").eq("id", id).maybeSingle())) as Game | null,
    saveGame: (g) => upsert("games", [{ id: g.id, play_id: g.playId, app_store_id: g.appStoreId, data: g }]),
    reviews: async (id) =>
      (await all("reviews", "id,platform,date,score,version,text", id, "id")).map((r): Review => ({ ...r, gameId: id, date: new Date(r.date).toISOString() })),
    saveReviews: (id, r) => upsert("reviews", r.map((x) => ({ id: x.id, game_id: id, platform: x.platform, date: x.date, score: x.score, version: x.version, text: x.text }))),
    classifications: async (id) => (await all("classifications", "data,review_id", id, "review_id")).map(data) as Classification[],
    saveClassifications: (id, c) => upsert("classifications", c.map((x) => ({ review_id: x.reviewId, game_id: id, engine: x.engine, data: x }))),
    report: async (id) => data(ok(await db.from("reports").select("data").eq("game_id", id).maybeSingle())) as Report | null,
    reports: async () => (ok(await db.from("reports").select("data")) as any[]).map(data) as Report[],
    saveReport: async (r) => {
      await upsert("reports", [{ game_id: r.gameId, built_at: r.builtAt, data: r }]);
      ok(await db.from("versions").delete().eq("game_id", r.gameId));
      const rows = (["play", "appstore"] as const).flatMap((platform) =>
        (r.timelines[platform]?.points ?? []).map((p) => ({ game_id: r.gameId, platform, label: p.label, first_seen: p.firstSeen, negatives: p.negatives, data: p })),
      );
      await upsert("versions", rows);
    },
    lastScan: async (id) => data(ok(await db.from("scans").select("data").eq("game_id", id).order("at", { ascending: false }).limit(1).maybeSingle())) as Scan | null,
    saveScan: (s) => upsert("scans", [{ id: s.id, game_id: s.gameId, at: s.at, data: s }]),
    bump: async (key) => ok(await db.rpc("bump_counter", { k: key })) as number,
    translation: async (k) => (ok(await db.from("translations").select("text").eq("key", k).maybeSingle()) as any)?.text ?? null,
    saveTranslation: (k, text) => upsert("translations", [{ key: k, text }]),
    log: async (kind, d) => {
      const { error } = await db.from(kind === "chat" ? "chat_logs" : "usage_logs").insert({ data: d });
      if (error) console.error("log failed", error.message);
    },
  };
}
