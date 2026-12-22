import type { Game, Report } from "./types";
import type { Voice } from "./voices";

export type Mix = { total: number; leaving: number; other: number };
/** Everything a game page shows. */
export type GameView = { game: Game; report: Report; voices: Voice[]; mix: Mix | null };

/**
 * A new game analyzed on a site that cannot save it. It stays in this browser tab only.
 * The parsed value is kept so React sees the same object on every read.
 */
const KEY = "poq-new-game";
let held: GameView | null | undefined;
export function keepView(v: GameView) {
  held = v;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    // Storage is full or blocked: the page still works until it is reloaded.
  }
}
export function keptView(): GameView | null {
  if (held === undefined) {
    try {
      held = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as GameView | null;
    } catch {
      held = null;
    }
  }
  return held;
}
