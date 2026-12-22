import { storage } from "@/lib/storage";
import { searchStores } from "@/lib/stores";
import { fail } from "@/lib/sse";
export async function GET(req: Request) {
  try {
    const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 80);
    if (q.length < 2) return Response.json({ results: [], failed: [] });
    const [{ results, failed }, games] = await Promise.all([searchStores(q), storage().games()]);
    const known = new Set(games.flatMap((g) => [g.playId, g.appStoreId]));
    return Response.json({ results: results.filter((r) => !known.has(r.storeId)), failed });
  } catch (e) {
    return fail(e);
  }
}
