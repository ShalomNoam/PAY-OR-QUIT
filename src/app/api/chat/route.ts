import { z } from "zod";
import { runChat } from "@/lib/ai/chat";
import { aiEnabled } from "@/lib/ai/client";
import { AppError } from "@/lib/errors";
import { enforce } from "@/lib/limits";
import { fail, sse } from "@/lib/sse";
export const maxDuration = 120;
const Body = z.object({
  lang: z.enum(["en", "he"]),
  gameIds: z.array(z.string().regex(/^[a-z0-9-]{1,80}$/)).max(2),
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(6000) })).min(1).max(13),
});
export async function POST(req: Request) {
  try {
    const b = Body.safeParse(await req.json().catch(() => null));
    if (!b.success || b.data.messages.at(-1)!.role !== "user" || b.data.messages[0].role !== "user" || b.data.messages.at(-1)!.content.length > 1000) throw new AppError("generic", 400);
    if (!aiEnabled()) throw new AppError("ai_unavailable", 503);
    await enforce(req, "chat");
    return sse((send, signal) => runChat(b.data.messages, { gameIds: b.data.gameIds }, b.data.lang, send, signal));
  } catch (e) {
    return fail(e);
  }
}
