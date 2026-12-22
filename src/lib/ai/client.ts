import Anthropic from "@anthropic-ai/sdk";
import { storage } from "../storage";

export const MODELS = { classify: "claude-haiku-5-5", judge: "claude-sonnet-5-5", leaving: "claude-sonnet-5-5", idea: "claude-sonnet-5-5", chat: "claude-sonnet-5-5", translate: "claude-haiku-5-5" } as const;

/** USD per million tokens, for the usage log only. */
const PRICE: Record<string, [number, number]> = { "claude-haiku-5-5": [0.1, 0.5], "claude-sonnet-5-5": [2, 10] };

let client: Anthropic | null = null;
export const aiEnabled = () => !!process.env.ANTHROPIC_API_KEY;
export function anthropic() {
  if (!aiEnabled()) throw new AiUnavailable();
  return (client ??= new Anthropic({ maxRetries: 4 }));
}
export class AiUnavailable extends Error {
  constructor() {
    super("ANTHROPIC_API_KEY is not set");
  }
}

type Usage = { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null };
export async function logUsage(task: string, model: string, u: Usage, extra: Record<string, unknown> = {}) {
  const [i, o] = PRICE[model] ?? [0, 0];
  const usd = ((u.input_tokens + (u.cache_creation_input_tokens ?? 0) * 1.25 + (u.cache_read_input_tokens ?? 0) * 0.1) * i + u.output_tokens * o) / 1e6;
  await storage().log("usage", { task, model, input: u.input_tokens, output: u.output_tokens, cacheRead: u.cache_read_input_tokens ?? 0, usd: extra.batch ? usd / 2 : usd, ...extra });
}

export async function pool<T, R>(items: T[], size: number, fn: (t: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i], i);
      }
    }),
  );
  return out;
}
