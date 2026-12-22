import { describe, expect, it } from "vitest";
import { isProjectPage } from "../src/lib/pages";

describe("isProjectPage", () => {
  it("covers the landing page and the project's own pages", () => {
    for (const p of ["/", "/problem", "/video", "/prd", "/about"]) expect(isProjectPage(p)).toBe(true);
  });
  it("leaves the demo pages with the demo header and chat", () => {
    for (const p of ["/demo", "/compare", "/game/wordscapes", "/game/new"]) expect(isProjectPage(p)).toBe(false);
  });
});
