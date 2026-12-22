import { fail } from "@/lib/sse";
import { storage } from "@/lib/storage";
import { voicesOf } from "@/lib/voices";
/** Texts for the dots of one game. They are fetched on demand, so the home page stays light. */
export async function GET(req: Request) {
  try {
    const id = new URL(req.url).searchParams.get("game") ?? "";
    const report = /^[a-z0-9-]{1,80}$/.test(id) ? await storage().report(id) : null;
    if (!report) return Response.json({ voices: [] }, { status: 404 });
    return Response.json({ voices: await voicesOf(report) }, { headers: { "cache-control": "private, max-age=60" } });
  } catch (e) {
    return fail(e);
  }
}
