import { z } from "zod";
import { translateReview } from "@/lib/ai/chat";
import { aiEnabled } from "@/lib/ai/client";
import { AppError } from "@/lib/errors";
import { enforceGlobal } from "@/lib/limits";
import { fail } from "@/lib/sse";
import { storage } from "@/lib/storage";
/** Takes a review id, not free text, so this route cannot be used as a general translator. */
const Body = z.object({ gameId: z.string().regex(/^[a-z0-9-]{1,80}$/), reviewId: z.string().min(3).max(80) });
export async function POST(req: Request) {
  try {
    const b = Body.safeParse(await req.json().catch(() => null));
    if (!b.success) throw new AppError("not_found", 400);
    const db = storage();
    const key = `he:${b.data.reviewId}`;
    const cached = await db.translation(key);
    if (cached) return Response.json({ text: cached });
    if (!aiEnabled()) throw new AppError("ai_unavailable", 503);
    const review = (await db.reviews(b.data.gameId)).find((r) => r.id === b.data.reviewId);
    if (!review) throw new AppError("not_found", 404);
    await enforceGlobal("translate");
    const text = await translateReview(review.text);
    await db.saveTranslation(key, text);
    return Response.json({ text });
  } catch (e) {
    return fail(e);
  }
}
