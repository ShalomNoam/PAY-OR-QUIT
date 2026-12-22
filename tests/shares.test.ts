import { describe, expect, it } from "vitest";
import { leaveRate, perHundred, rankTopics, sampleMix, shareOf, sortCards, type Labeled } from "../src/lib/aggregate";

describe("perHundred", () => {
  it("adds up to 100 and follows the counts", () => {
    expect(perHundred([823, 0, 0])).toEqual([100, 0, 0]);
    const p = perHundred([300, 250, 170, 103]);
    expect(p.reduce((a, b) => a + b, 0)).toBe(100);
    expect(p).toEqual([36, 30, 21, 13]);
  });
  it("gives the leftover to the largest remainders", () => {
    expect(perHundred([1, 1, 1])).toEqual([34, 33, 33]);
  });
  it("is all zeros when there is nothing to split", () => {
    expect(perHundred([0, 0])).toEqual([0, 0]);
  });
});

describe("rankTopics", () => {
  it("orders by share and leads with one clear topic", () => {
    expect(rankTopics({ ads: 0.2, pay: 0.4, bugs: 0.1, play: 0.3 })).toEqual({ order: ["pay", "play", "ads", "bugs"], lead: ["pay"] });
  });
  it("marks two topics under 3 points apart as almost equal", () => {
    expect(rankTopics({ ads: 0.2, pay: 0.33, bugs: 0.1, play: 0.35 }).lead).toEqual(["play", "pay"]);
  });
  it("treats exactly 3 points as a clear gap", () => {
    expect(rankTopics({ pay: 0.4, play: 0.37 }).lead).toEqual(["pay"]);
  });
  it("can put three topics in the lead", () => {
    expect(rankTopics({ ads: 0.3, pay: 0.31, bugs: 0.1, play: 0.29 }).lead).toEqual(["pay", "ads", "play"]);
  });
  it("is empty without topics", () => {
    expect(rankTopics({})).toEqual({ order: [], lead: [] });
  });
});

const card = (name: string, quit: number, reviews: number) => ({ game: { name }, quit, reviews });
describe("leave rate", () => {
  it("divides leaving players by reviews", () => {
    expect(leaveRate(card("a", 140, 2000))).toBe(0.07);
    expect(leaveRate(card("a", 3, 0))).toBe(0);
    expect(shareOf(1, 4)).toBe(0.25);
  });
  it("sorts by rate, then by name", () => {
    const list = [card("Beta", 10, 100), card("alpha", 10, 100), card("Gamma", 30, 100)];
    expect(sortCards(list, "rate").map((c) => c.game.name)).toEqual(["Gamma", "alpha", "Beta"]);
    expect(sortCards(list, "name").map((c) => c.game.name)).toEqual(["alpha", "Beta", "Gamma"]);
    expect(list[0].game.name).toBe("Beta");
  });
});

describe("sampleMix", () => {
  it("counts leaving players and other unhappy players", () => {
    const l = (quit: boolean) => ({ c: { quit_signal: quit } }) as Labeled;
    expect(sampleMix([l(true), l(true), l(false)])).toEqual({ total: 3, leaving: 2, other: 1 });
  });
});
