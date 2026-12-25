import { createHash } from "node:crypto";
import { AppError } from "./errors";
import { canSave } from "./features";
import { storage } from "./storage";

const env = (k: string, d: number) => Number(process.env[k]) || d;
export const LIMITS = { analyze: 5, scan: 10, chat: 30 } as const;
/** Without a database each server counts for itself, so the daily caps start lower. The real ceiling is the credit on the API account. */
const cap = (saved: number, alone: number) => (canSave(process.env) ? saved : alone);
const globalCap = { analyze: () => env("MAX_DAILY_ANALYSES", cap(40, 10)), scan: () => env("MAX_DAILY_SCANS", cap(200, 50)), chat: () => env("MAX_DAILY_CHATS", cap(500, 100)), translate: () => env("MAX_DAILY_TRANSLATIONS", cap(500, 100)) };

/** The address is hashed with a secret and only lives inside a counter key. */
function who(req: Request) {
  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  return createHash("sha256").update(`${process.env.SUPABASE_SERVICE_KEY ?? "pay-or-quit"}:${ip}`).digest("hex").slice(0, 16);
}

export async function enforce(req: Request, kind: keyof typeof LIMITS) {
  const now = new Date().toISOString();
  const window = kind === "chat" ? now.slice(0, 13) : now.slice(0, 10);
  if ((await storage().bump(`${kind}:${who(req)}:${window}`)) > LIMITS[kind]) throw new AppError(`limit_${kind}`, 429, { n: LIMITS[kind] });
  await enforceGlobal(kind);
}
export async function enforceGlobal(kind: keyof typeof globalCap) {
  if ((await storage().bump(`global:${kind}:${new Date().toISOString().slice(0, 10)}`)) > globalCap[kind]()) throw new AppError("limit_global", 429);
}
