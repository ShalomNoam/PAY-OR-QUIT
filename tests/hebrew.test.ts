import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { noCommaVav } from "../src/lib/hebrew";

describe("noCommaVav", () => {
  it("drops the comma before a word that starts with vav", () => {
    expect(noCommaVav("לבדוק את הקוביות, ולפרסם את התוצאה")).toBe("לבדוק את הקוביות ולפרסם את התוצאה");
    expect(noCommaVav("פרסומות, תשלומים, ותקלות")).toBe("פרסומות, תשלומים ותקלות");
  });
  it("leaves other commas alone", () => {
    for (const s of ["פרסומות, תשלומים", "ads, payments, and bugs", "50,000 ביקורות"]) expect(noCommaVav(s)).toBe(s);
  });
  it("holds for every Hebrew text on the site", () => {
    const files = ["src/i18n/he.json", "src/lib/pages.ts", "src/lib/prd.ts", "src/lib/templates.ts", ...readdirSync("data/reports").map((f) => `data/reports/${f}`)];
    expect(files.filter((f) => { const s = readFileSync(f, "utf8"); return noCommaVav(s) !== s; })).toEqual([]);
  });
});
