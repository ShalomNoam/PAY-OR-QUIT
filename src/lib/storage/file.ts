import { promises as fs } from "node:fs";
import path from "node:path";
import type { Classification, Game, Report, Review, Scan } from "../types";
import type { Storage } from "./types";

const ROOT = process.env.DATA_DIR ?? path.join(/* turbopackIgnore: true */ process.cwd(), "data");
const safe = (id: string) => {
  if (!/^[a-z0-9-]{1,80}$/.test(id)) throw new Error("Bad id");
  return id;
};

/** Writes also land in memory, so a read-only disk (serverless) still works for the life of the process. */
const memory = new Map<string, unknown>();
async function read<T>(file: string, fallback: T): Promise<T> {
  if (memory.has(file)) return memory.get(file) as T;
  try {
    return JSON.parse(await fs.readFile(path.join(/* turbopackIgnore: true */ ROOT, file), "utf8")) as T;
  } catch {
    return fallback;
  }
}
async function write(file: string, value: unknown) {
  const p = path.join(/* turbopackIgnore: true */ ROOT, file);
  try {
    await fs.mkdir(path.dirname(p), { recursive: true });
    const tmp = `${p}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(value));
    await fs.rename(tmp, p);
  } catch {
    memory.set(file, value);
  }
}
let chain: Promise<unknown> = Promise.resolve();
/** Serialises read-modify-write so parallel requests do not lose updates. */
function locked<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(fn, fn);
  chain = run.catch(() => {});
  return run;
}
const upsert = <T>(old: T[], add: T[], key: (t: T) => string) => [...new Map([...old, ...add].map((x) => [key(x), x])).values()];

export const fileStorage: Storage = {
  kind: "file",
  games: () => read<Game[]>("games.json", []),
  game: async (id) => (await read<Game[]>("games.json", [])).find((g) => g.id === id) ?? null,
  saveGame: (g) => locked(async () => write("games.json", upsert(await read<Game[]>("games.json", []), [g], (x) => x.id))),
  reviews: (id) => read<Review[]>(`reviews/${safe(id)}.json`, []),
  saveReviews: (id, r) => locked(async () => write(`reviews/${safe(id)}.json`, upsert(await read<Review[]>(`reviews/${id}.json`, []), r, (x) => x.id))),
  classifications: (id) => read<Classification[]>(`classifications/${safe(id)}.json`, []),
  saveClassifications: (id, c) =>
    locked(async () => write(`classifications/${safe(id)}.json`, upsert(await read<Classification[]>(`classifications/${id}.json`, []), c, (x) => x.reviewId))),
  report: async (id) => (/^[a-z0-9-]{1,80}$/.test(id) ? read<Report | null>(`reports/${id}.json`, null) : null),
  reports: async () => {
    const games = await read<Game[]>("games.json", []);
    return (await Promise.all(games.map((g) => read<Report | null>(`reports/${safe(g.id)}.json`, null)))).filter((r): r is Report => !!r);
  },
  saveReport: (r) => locked(() => write(`reports/${safe(r.gameId)}.json`, r)),
  lastScan: (id) => read<Scan | null>(`scans/${safe(id)}.json`, null),
  saveScan: (s) => locked(() => write(`scans/${safe(s.gameId)}.json`, s)),
  bump: (key) =>
    locked(async () => {
      const day = new Date().toISOString().slice(0, 10);
      const file = `runtime/counters-${day}.json`;
      const all = await read<Record<string, number>>(file, {});
      all[key] = (all[key] ?? 0) + 1;
      await write(file, all);
      return all[key];
    }),
  translation: async (k) => (await read<Record<string, string>>("runtime/translations.json", {}))[k] ?? null,
  saveTranslation: (k, t) => locked(async () => write("runtime/translations.json", { ...(await read<Record<string, string>>("runtime/translations.json", {})), [k]: t })),
  log: async (kind, data) => {
    try {
      await fs.mkdir(path.join(/* turbopackIgnore: true */ ROOT, "runtime"), { recursive: true });
      await fs.appendFile(path.join(/* turbopackIgnore: true */ ROOT, `runtime/${kind}.jsonl`), JSON.stringify({ at: new Date().toISOString(), ...data }) + "\n");
    } catch {
      console.log(kind, JSON.stringify(data));
    }
  },
};
