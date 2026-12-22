import { expect, it } from "vitest";
import en from "../src/i18n/en.json";
import he from "../src/i18n/he.json";
it("has the same keys and placeholders in both languages", () => {
  expect(Object.keys(he).sort()).toEqual(Object.keys(en).sort());
  const ph = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();
  for (const k of Object.keys(en) as (keyof typeof en)[]) expect(ph(he[k]), k).toEqual(ph(en[k]));
});
