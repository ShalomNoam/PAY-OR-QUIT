import { describe, expect, it } from "vitest";
import { boldRuns } from "../src/lib/bold";

describe("boldRuns", () => {
  it("splits bold and plain text", () => {
    expect(boldRuns("1. **פרסומות** אחרי כל תור [R3]")).toEqual([{ text: "1. ", bold: false }, { text: "פרסומות", bold: true }, { text: " אחרי כל תור [R3]", bold: false }]);
  });
  it("never shows a half-written or unclosed mark", () => {
    for (const s of ["a *", "a **", "a **b", "a **b*", "**a** b **c"]) expect(boldRuns(s).map((r) => r.text).join("")).not.toContain("*");
    expect(boldRuns("a **b").every((r) => !r.bold)).toBe(true);
  });
  it("keeps plain text and a single star as they are", () => {
    expect(boldRuns("5 * 3")).toEqual([{ text: "5 * 3", bold: false }]);
    expect(boldRuns("")).toEqual([]);
  });
});
