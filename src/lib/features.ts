/** What this copy of the site can really do. Buttons that would only fail are hidden. */
export type Features = { /** Translate reviews. Needs the AI key. */ translate: boolean; /** Look for new reviews of a game in the library. Needs the AI key. Without somewhere to save, only this visitor sees the result. */ refresh: boolean };
type Env = Record<string, string | undefined>;

/** Vercel has no writable disk, so without a database nothing saved there lasts or reaches other visitors. */
export const canSave = (env: Env) => !env.VERCEL || !!(env.SUPABASE_URL && env.SUPABASE_SERVICE_KEY);
export function featuresOf(env: Env): Features {
  const ai = !!env.ANTHROPIC_API_KEY;
  return { translate: ai, refresh: ai };
}
