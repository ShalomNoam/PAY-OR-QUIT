import { z } from "zod";
import { AppError } from "@/lib/errors";
import { enforce } from "@/lib/limits";
import { analyzeGame } from "@/lib/pipeline";
import { fail, sse } from "@/lib/sse";
export const maxDuration = 300;
const Body = z.union([
  z.object({ platform: z.literal("play"), storeId: z.string().regex(/^[\w.]{3,150}$/) }),
  z.object({ platform: z.literal("appstore"), storeId: z.string().regex(/^\d{5,15}$/) }),
]);
export async function POST(req: Request) {
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return fail(new AppError("not_found", 400));
  return sse((send) => analyzeGame(b.data.platform, b.data.storeId, send, () => enforce(req, "analyze")));
}
