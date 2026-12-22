import { COMPLAINTS, TOPICS, topicOf } from "../src/lib/types";
import { describe, expect, it } from "vitest";
import { layout, type Group, type Scene } from "../src/lib/dots";
const make = (sizes: number[], from = 0): Group[] => sizes.map((n, g) => ({ id: `g${g}`, members: Array.from({ length: n }, () => from++) }));
const scenes: [string, Scene, number][] = [
  ["one", { kind: "one", member: 3 }, 1],
  ["bars", { kind: "bars", groups: make([777, 607, 233, 210, 161, 49, 143]) }, 2180],
  ["versus", { kind: "versus", a: make([82, 31, 7, 6, 1]), b: make([145, 8, 7, 9, 2], 500) }, 298],
];
for (const [W, H] of [[343, 250], [343, 440], [700, 640], [1200, 800]] as const)
  it.each(scenes)(`keeps every dot of %s inside ${W}x${H}`, (_, scene, n) => {
    for (const rtl of [false, true]) {
      const l = layout(scene, W, H, rtl);
      expect(l.at.size).toBe(n);
      expect(l.r).toBeGreaterThan(0.6);
      for (const [x, y] of l.at.values()) {
        expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(W);
        expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(H);
      }
    }
  });

describe("topics", () => {
  it("puts every complaint under exactly one of the four topics", () => {
    const by = Object.groupBy(COMPLAINTS, topicOf);
    expect(Object.keys(by).sort()).toEqual([...TOPICS].sort());
    expect(by.ads).toEqual(["forced_ads"]);
    expect(by.bugs).toEqual(["bugs_crashes"]);
  });
});
