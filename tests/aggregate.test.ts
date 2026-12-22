import { describe, expect, it } from "vitest";
import { buildTimeline, compareVersions, join, painMap, paySplit, quitReasons, statusOf, topQuitReason, trendOf, type Labeled } from "../src/lib/aggregate";
import type { Complaint, Review, Sentiment } from "../src/lib/types";

let n = 0;
function mk(o: { v?: string | null; d?: string; cs?: Complaint[]; quit?: boolean; s?: Sentiment }): Labeled {
  const id = `r${n++}`;
  const r: Review = { id, gameId: "g", platform: "play", date: `${o.d ?? "2026-01-01"}T00:00:00.000Z`, score: 1, text: "x", version: o.v === undefined ? "1.0" : o.v };
  return { r, c: { reviewId: id, sentiment: o.s ?? "negative", complaints: o.cs ?? [], quit_signal: !!o.quit, intensity: 1, evidence: "", engine: "ai" } };
}
/** `total` negatives on a version, `hits` of them about forced ads. */
const ver = (v: string, total: number, hits: number) => Array.from({ length: total }, (_, i) => mk({ v, cs: i < hits ? ["forced_ads"] : ["bugs_crashes"] }));
const status = (...x: Labeled[][]) => statusOf(buildTimeline(x.flat(), "version"), "forced_ads").status;

describe("shares", () => {
  it("uses negative reviews as the denominator", () => {
    const x = [mk({ cs: ["forced_ads"], quit: true }), mk({ cs: ["forced_ads", "bugs_crashes"] }), mk({}), mk({}), mk({ s: "positive", cs: ["forced_ads"] })];
    const ads = painMap(x).find((p) => p.complaint === "forced_ads")!;
    expect(ads).toMatchObject({ count: 2, share: 0.5, quitCount: 1, quitRate: 0.5, side: "pay" });
    expect(paySplit(x)).toMatchObject({ payOnly: 1, both: 1, playOnly: 0, none: 2, payShare: 0.5, playShare: 0.25 });
  });
  it("ranks the top reason inside quit-signal reviews and skips other", () => {
    const x = [mk({ cs: ["other"], quit: true }), mk({ cs: ["other"], quit: true }), mk({ cs: ["prices"], quit: true }), mk({ cs: ["forced_ads"] }), mk({ cs: ["forced_ads"] })];
    expect(topQuitReason(x)).toMatchObject({ complaint: "prices", count: 1, share: 1 / 3 });
    expect(topQuitReason([])).toBeNull();
  });
  it("joins only classified reviews", () => {
    const a = mk({}), b = mk({});
    expect(join([a.r, b.r], [b.c])).toHaveLength(1);
  });
});

describe("timeline", () => {
  it("sorts versions numerically", () => {
    expect(["5.10", "5.9", "5.2.1"].sort(compareVersions)).toEqual(["5.2.1", "5.9", "5.10"]);
  });
  it("merges thin versions into a neighbour without losing reviews", () => {
    const t = buildTimeline([...ver("1.0", 60, 6), ...ver("1.1", 5, 5), ...ver("1.2", 40, 4)], "version")!;
    expect(t.points.map((p) => p.label)).toEqual(["v1.0", "v1.1–1.2"]);
    expect(t.points.reduce((s, p) => s + p.negatives, 0)).toBe(105);
    expect(t.points[1]).toMatchObject({ negatives: 45, lowConfidence: true });
    expect(t.points[0].lowConfidence).toBe(false);
  });
  it("leaves out versions with only a few stray reviews", () => {
    const t = buildTimeline([...ver("0.1", 2, 2), ...ver("1.0", 60, 6), ...ver("1.1", 60, 6)], "version")!;
    expect(t.points.map((p) => p.label)).toEqual(["v1.0", "v1.1"]);
  });
  it("ignores reviews with no version, and groups months", () => {
    expect(buildTimeline([mk({ v: null })], "version")).toBeNull();
    const m = buildTimeline([...Array.from({ length: 30 }, () => mk({ d: "2026-01-05" })), ...Array.from({ length: 30 }, () => mk({ d: "2026-02-05" }))], "month")!;
    expect(m.points.map((p) => p.label)).toEqual(["2026-01", "2026-02"]);
  });
});

describe("status badges", () => {
  it("open when the latest share is still high", () => expect(status(ver("1", 100, 10), ver("2", 100, 35), ver("3", 100, 33))).toBe("open"));
  it("partly improved when it dropped but is above baseline", () => expect(status(ver("1", 100, 8), ver("2", 100, 35), ver("3", 100, 18))).toBe("partly"));
  it("resolved after two versions back at baseline", () => expect(status(ver("1", 100, 10), ver("2", 100, 35), ver("3", 100, 11), ver("4", 100, 9))).toBe("resolved"));
  it("one good version is not enough for resolved", () => expect(status(ver("1", 100, 10), ver("2", 100, 35), ver("3", 100, 9))).toBe("partly"));
  it("no earlier baseline means it cannot be resolved", () => expect(status(ver("1", 100, 35), ver("2", 100, 5), ver("3", 100, 5))).toBe("partly"));
  it("small-sample noise is not an improvement", () => expect(status(ver("1", 30, 5), ver("2", 30, 9), ver("3", 30, 6))).toBe("open"));
  it("a rise in the latest version is open", () => expect(status(ver("1", 100, 10), ver("2", 100, 40))).toBe("open"));
  it("insufficient with one point", () => expect(status(ver("1", 100, 10))).toBe("insufficient"));
});

describe("trend", () => {
  const dir = (...x: Labeled[][]) => trendOf(buildTimeline(x.flat(), "version"), "forced_ads")?.direction;
  it("goes down, up, or stays unclear", () => {
    expect(dir(ver("1", 100, 35), ver("2", 100, 10))).toBe("down");
    expect(dir(ver("1", 100, 10), ver("2", 100, 35))).toBe("up");
    expect(dir(ver("1", 30, 4), ver("2", 30, 7))).toBe("flat");
    expect(dir(ver("1", 100, 10))).toBeUndefined();
  });
});

it("ranks quit reasons with the report's top reason first, also on a tie", () => {
  const x = [mk({ cs: ["prices"], quit: true }), mk({ cs: ["forced_ads"], quit: true }), mk({ cs: ["prices"] }), mk({ cs: ["bugs_crashes"] })];
  const list = quitReasons({ pain: painMap(x), counts: { reviews: 4, negative: 4, quit: 2, play: 4, appstore: 0 }, top: { ...topQuitReason(x)!, quotes: [] } });
  expect(list.map((r) => [r.complaint, r.share])).toEqual([["forced_ads", 0.5], ["prices", 0.5]]);
});
