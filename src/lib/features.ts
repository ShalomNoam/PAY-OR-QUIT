/** What this copy of the site can really do. Buttons that would only fail are hidden. */
export type Features = { /** Translate reviews. Needs the AI key. */ translate: boolean; /** Fetch new reviews. Needs the AI key and somewhere to save. */ refresh: boolean; /** Analyze a new game. Needs somewhere to save. */ analyze: boolean };

export function featuresOf(env: Record<string, string | undefined>): Features {
  const ai = !!env.ANTHROPIC_API_KEY;
  // Vercel has no writable disk, so results last only if a database is connected.
  const saves = !env.VERCEL || !!(env.SUPABASE_URL && env.SUPABASE_SERVICE_KEY);
  return { translate: ai, refresh: ai && saves, analyze: saves };
}
