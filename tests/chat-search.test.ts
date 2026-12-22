import { describe, expect, it } from "vitest";
import type { Labeled } from "../src/lib/aggregate";
import { searchReviews, spread } from "../src/lib/ai/search";
import type { Complaint } from "../src/lib/types";

const row = (id: string, text: string, complaints: Complaint[], over: { sentiment?: "positive" | "negative"; quit?: boolean; date?: string } = {}): Labeled => ({
  r: { id, gameId: "g", platform: "play", date: over.date ?? "2026-01-01", score: 1, text, version: null },
  c: { reviewId: id, sentiment: over.sentiment ?? "negative", complaints, quit_signal: !!over.quit, intensity: 1, evidence: "", engine: "ai" },
});
const x = [
  row("a", "It crashes on Dragon Nest", ["bugs_crashes"], { date: "2026-03-01" }),
  row("b", "Dragon nest is too hard, deleted", ["difficulty_spike"], { quit: true }),
  row("c", "Love the dragons", [], { sentiment: "positive" }),
  row("d", "Too many ads (again)", ["forced_ads"]),
];
const ids = (l: Labeled[]) => l.map((y) => y.r.id);

describe("chat review search", () => {
  it("counts exactly what fits the filter", () => {
    expect(ids(searchReviews(x, { keywords: ["dragon nest"] })).sort()).toEqual(["a", "b"]);
    expect(ids(searchReviews(x, { keywords: ["crash"] }))).toEqual(["a"]);
    expect(ids(searchReviews(x, { mood: "positive" }))).toEqual(["c"]);
    expect(ids(searchReviews(x, { leaving: true }))).toEqual(["b"]);
    expect(ids(searchReviews(x, { topic: "forced_ads", keywords: ["dragon"] }))).toEqual([]);
  });
  it("matches from the start of a word and treats signs as text", () => {
    expect(searchReviews(x, { keywords: ["gain"] })).toEqual([]);
    expect(ids(searchReviews(x, { keywords: ["ads (again"] }))).toEqual(["d"]);
  });
  it("can put the newest first", () => expect(ids(searchReviews(x, { recent: true }))[0]).toBe("a"));
  it("does not let one complaint fill the list, and still fills it", () => {
    const many = [...Array.from({ length: 6 }, (_, i) => row(`m${i}`, "ads", ["forced_ads"])), ...x.slice(0, 2)];
    expect(ids(spread(many, 3))).toEqual(["m0", "a", "b"]);
    expect(spread(many, 8)).toHaveLength(8);
  });
});
