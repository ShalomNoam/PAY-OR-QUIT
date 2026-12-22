import { describe, expect, it } from "vitest";
import { canSave, featuresOf } from "../src/lib/features";

const db = { SUPABASE_URL: "u", SUPABASE_SERVICE_KEY: "k" };
describe("features", () => {
  it("knows that Vercel without a database cannot save", () => {
    expect(canSave({ VERCEL: "1" })).toBe(false);
    expect(canSave({ VERCEL: "1", ...db })).toBe(true);
    expect(canSave({})).toBe(true);
  });
  it("hides what would fail on Vercel", () => {
    expect(featuresOf({ VERCEL: "1" })).toEqual({ translate: false, refresh: false });
    expect(featuresOf({ VERCEL: "1", ANTHROPIC_API_KEY: "x" })).toEqual({ translate: true, refresh: false });
  });
  it("shows everything with a key and somewhere to save", () => {
    expect(featuresOf({ ANTHROPIC_API_KEY: "x" })).toEqual({ translate: true, refresh: true });
    expect(featuresOf({ VERCEL: "1", ANTHROPIC_API_KEY: "x", ...db })).toEqual({ translate: true, refresh: true });
  });
});
