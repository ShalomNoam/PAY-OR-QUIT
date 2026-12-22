import { describe, expect, it } from "vitest";
import type { Labeled } from "../src/lib/aggregate";
import { planReviews, readActions } from "../src/lib/ai/plan";

const row = (id: string, quit: boolean, date: string, sentiment: "negative" | "positive" = "negative"): Labeled => ({
  r: { id, gameId: "g", platform: "play", date, score: 1, text: `A long enough review text ${id}`, version: null },
  c: { reviewId: id, sentiment, complaints: ["forced_ads"], quit_signal: quit, intensity: 1, evidence: "", engine: "ai" },
});
const b = { en: "x", he: "x" };
const action = (reviews: number[], title = "x") => ({ complaint: "forced_ads" as const, kind: "fix" as const, title: { en: title, he: title }, why: b, steps: [b], metric: b, guardrail: b, reviews });
const read = ["a", "b", "c", "d", "e"].map((id) => row(id, true, "2026-01-01"));

describe("action plan", () => {
  it("reads players who are leaving first, then the newest", () => {
    const x = [row("old", false, "2026-01-01"), row("new", false, "2026-02-01"), row("quit", true, "2025-01-01"), row("happy", false, "2026-03-01", "positive")];
    expect(planReviews(x).map((l) => l.r.id)).toEqual(["quit", "new", "old"]);
  });
  it("counts each real review once and ignores numbers that were never sent", () => {
    expect(readActions([action([1, 1, 2, 3, 99, 0])], read)[0].proof.map((q) => q.id)).toEqual(["a", "b", "c"]);
  });
  it("drops actions with too little behind them or an empty text", () => {
    expect(readActions([action([1, 2]), action([1, 2, 3], " ")], read)).toEqual([]);
  });
  it("puts the action with the most players first", () => {
    expect(readActions([action([1, 2, 3], "few"), action([1, 2, 3, 4], "many")], read).map((a) => a.title.en)).toEqual(["many", "few"]);
  });
});
