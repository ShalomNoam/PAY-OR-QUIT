import { describe, expect, it } from "vitest";
import { featuresOf } from "../src/lib/features";

describe("features", () => {
  const db = { SUPABASE_URL: "u", SUPABASE_SERVICE_KEY: "k" };
  it("hides everything that would fail on Vercel without a key or a database", () => {
    expect(featuresOf({ VERCEL: "1" })).toEqual({ translate: false, refresh: false, analyze: false });
    expect(featuresOf({ VERCEL: "1", ANTHROPIC_API_KEY: "x" })).toEqual({ translate: true, refresh: false, analyze: false });
  });
  it("shows everything locally with a key, or on Vercel with a key and a database", () => {
    const all = { translate: true, refresh: true, analyze: true };
    expect(featuresOf({ ANTHROPIC_API_KEY: "x" })).toEqual(all);
    expect(featuresOf({ VERCEL: "1", ANTHROPIC_API_KEY: "x", ...db })).toEqual(all);
  });
});
