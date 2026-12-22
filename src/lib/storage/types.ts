import type { Classification, Game, Report, Review, Scan } from "../types";
export interface Storage {
  kind: "file" | "supabase";
  games(): Promise<Game[]>;
  game(id: string): Promise<Game | null>;
  saveGame(g: Game): Promise<void>;
  reviews(gameId: string): Promise<Review[]>;
  /** Upserts by id. */
  saveReviews(gameId: string, r: Review[]): Promise<void>;
  classifications(gameId: string): Promise<Classification[]>;
  saveClassifications(gameId: string, c: Classification[]): Promise<void>;
  report(gameId: string): Promise<Report | null>;
  reports(): Promise<Report[]>;
  saveReport(r: Report): Promise<void>;
  lastScan(gameId: string): Promise<Scan | null>;
  saveScan(s: Scan): Promise<void>;
  /** Adds one and returns the new value. */
  bump(key: string): Promise<number>;
  translation(key: string): Promise<string | null>;
  saveTranslation(key: string, text: string): Promise<void>;
  log(kind: "chat" | "usage", data: Record<string, unknown>): Promise<void>;
}
