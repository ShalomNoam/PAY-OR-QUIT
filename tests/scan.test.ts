import { afterEach, describe, expect, it, vi } from "vitest";
import type { Classification, Review } from "../src/lib/types";

vi.mock("../src/lib/stores", async (real) => ({ ...(await real<object>()), fetchLatest: vi.fn() }));
vi.mock("../src/lib/ai/classify", async (real) => ({ ...(await real<object>()), classifyWithAi: vi.fn() }));
import { classifyWithAi } from "../src/lib/ai/classify";
import { scanGame } from "../src/lib/pipeline";
import { storage } from "../src/lib/storage";
import { fetchLatest } from "../src/lib/stores";
import type { GameView } from "../src/lib/game-view";

afterEach(() => vi.unstubAllEnvs());
describe("scan on a site that cannot save", () => {
  it("returns the updated page, writes nothing and labels each review once", async () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "test");
    const db = storage(), id = "words-with-friends";
    const before = (await db.report(id))!;
    const writes = (["saveReviews", "saveClassifications", "saveScan", "saveReport"] as const).map((k) => vi.spyOn(db, k).mockRejectedValue(new Error("no disk")));
    const fresh: Review = { id: "p_test-new", gameId: id, platform: "play", date: "2026-12-25T00:00:00.000Z", score: 1, text: "Too many ads, uninstalling", version: null };
    vi.mocked(fetchLatest).mockResolvedValue([fresh, ...(await db.reviews(id)).slice(0, 3)]);
    vi.mocked(classifyWithAi).mockImplementation(async (rs) => rs.map((r): Classification => ({ reviewId: r.id, sentiment: "negative", complaints: ["forced_ads"], quit_signal: true, intensity: 3, evidence: "", engine: "ai" })));
    const run = async () => {
      let done: unknown;
      await scanGame(id, (event, data) => { if (event === "done") done = data; });
      return done as { scan: { fresh: number }; view: GameView };
    };
    const { scan, view } = await run();
    expect(scan.fresh).toBe(1);
    expect(view.report.counts.reviews).toBe(before.counts.reviews + 1);
    expect(view.report.counts.quit).toBe(before.counts.quit + 1);
    expect(view.voices).toHaveLength(before.counts.quit + 1);
    await run();
    const labeled = vi.mocked(classifyWithAi).mock.calls.flatMap(([rs]) => rs.map((r) => r.id));
    expect(labeled.filter((x) => x === fresh.id)).toHaveLength(1);
    writes.forEach((w) => expect(w).not.toHaveBeenCalled());
  });
});
