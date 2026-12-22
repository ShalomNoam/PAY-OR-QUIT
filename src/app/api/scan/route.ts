import { z } from "zod";
import { AppError } from "@/lib/errors";
import { enforce } from "@/lib/limits";
import { scanGame } from "@/lib/pipeline";
import { fail, sse } from "@/lib/sse";
export const maxDuration = 120;
const Body = z.object({ gameId: z.string().regex(/^[a-z0-9-]{1,80}$/) });
export async function POST(req: Request) {
  try {
    const b = Body.safeParse(await req.json().catch(() => null));
    if (!b.success) throw new AppError("not_found", 400);
    await enforce(req, "scan");
    return sse((send) => scanGame(b.data.gameId, send));
  } catch (e) {
    return fail(e);
  }
}
