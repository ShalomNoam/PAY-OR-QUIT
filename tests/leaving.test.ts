import { describe, expect, it } from "vitest";
import { applyLeaving, readLeaving } from "../src/lib/ai/leaving";
import type { Classification, Review } from "../src/lib/types";

const review = (id: string) => ({ id, gameId: "g", platform: "play", date: "2026-01-01", score: 1, version: null, text: id }) as Review;
const label = (reviewId: string, over: Partial<Classification> = {}): Classification => ({ reviewId, sentiment: "negative", complaints: [], quit_signal: true, intensity: 2, evidence: "", engine: "ai", ...over });
const msg = (text: string) => ({ content: [{ type: "text", text, citations: null }] }) as unknown as Parameters<typeof readLeaving>[0];

describe("leaving check", () => {
  const rs = ["a", "b", "c", "d"].map(review);
  const got = readLeaving(msg(JSON.stringify({ results: [{ i: 0, leaving: "left" }, { i: 1, leaving: "considering" }, { i: 2, leaving: "no" }, { i: 9, leaving: "no" }, { i: 3, leaving: "?" }] })), rs);
  it("keeps players who left or may leave, and skips broken rows", () => expect([...got]).toEqual([["a", true], ["b", true], ["c", false]]));
  it("survives a broken answer", () => expect(readLeaving(msg("oops"), rs).size).toBe(0));
  it("only takes marks away, and leaves unchecked reviews alone", () => {
    const out = applyLeaving([label("a"), label("c"), label("d"), label("b", { quit_signal: false })], got);
    expect(out.map((c) => [c.reviewId, c.quit_signal, c.quit_checked])).toEqual([["a", true, true], ["c", false, true]]);
  });
});
