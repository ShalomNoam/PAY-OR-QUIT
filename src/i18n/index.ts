import type { Complaint, Lang } from "@/lib/types";
import en from "./en.json";
import he from "./he.json";

export type Key = keyof typeof en;
const dict: Record<Lang, Record<Key, string>> = { en, he };
export type Vars = Record<string, string | number>;

export function translate(lang: Lang, key: Key, vars?: Vars) {
  const s = dict[lang][key] ?? key;
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => String(vars[k] ?? m)) : s;
}
export const complaintName = (lang: Lang, c: Complaint) => translate(lang, `complaint.${c}`);
export const isLang = (x: unknown): x is Lang => x === "en" || x === "he";
const locale = { en: "en-US", he: "he-IL" };
export const fmt = {
  num: (l: Lang, n: number) => new Intl.NumberFormat(locale[l]).format(n),
  pct: (l: Lang, n: number) => new Intl.NumberFormat(locale[l], { style: "percent", maximumFractionDigits: 0 }).format(n),
  date: (l: Lang, d: string) => new Intl.DateTimeFormat(locale[l], { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(d)),
};
