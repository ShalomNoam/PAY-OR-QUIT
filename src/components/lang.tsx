"use client";
import Link from "next/link";
import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useState, type ComponentProps } from "react";
import { fmt, isLang, translate, type Key, type Vars } from "@/i18n";
import type { Complaint, Lang } from "@/lib/types";

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: Key, v?: Vars) => string; cname: (c: Complaint) => string; num: (n: number) => string; pct: (n: number) => string; date: (d: string) => string };
const C = createContext<Ctx | null>(null);
export const useLang = () => useContext(C)!;

function remember(lang: Lang) {
  try {
    localStorage.setItem("lang", lang);
  } catch {}
  document.cookie = `lang=${lang}; path=/; max-age=31536000; samesite=lax`;
}
function apply(lang: Lang) {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "he" ? "rtl" : "ltr";
  const u = new URL(location.href);
  if (lang === "he") u.searchParams.set("lang", "he");
  else u.searchParams.delete("lang");
  if (u.href !== location.href) window.history.replaceState(window.history.state, "", u);
}

export function LangProvider({ initial, children }: { initial: Lang; children: React.ReactNode }) {
  const [lang, set] = useState<Lang>(initial);
  const [said, setSaid] = useState("");
  const setLang = useCallback((l: Lang) => {
    set(l);
    remember(l);
    apply(l);
    setSaid(translate(l, "lang.changed"));
  }, []);
  useEffect(() => {
    // A shared ?lang= link wins; otherwise fall back to the stored choice.
    const q = new URLSearchParams(location.search).get("lang");
    if (isLang(q)) return remember(q);
    let saved: string | null = null;
    try {
      saved = localStorage.getItem("lang");
    } catch {}
    const next = isLang(saved) ? saved : initial;
    apply(next);
    // A transition lets late-hydrating parts finish in the server's language first.
    if (next !== initial) startTransition(() => set(next));
  }, [initial]);
  const value = useMemo<Ctx>(
    () => ({ lang, setLang, t: (k, v) => translate(lang, k, v), cname: (c) => translate(lang, `complaint.${c}`), num: (n) => fmt.num(lang, n), pct: (n) => fmt.pct(lang, n), date: (d) => fmt.date(lang, d) }),
    [lang, setLang],
  );
  return (
    <C.Provider value={value}>
      {children}
      <div aria-live="polite" className="sr-only">{said}</div>
    </C.Provider>
  );
}

export const withLang = (href: string, lang: Lang) => (lang === "he" ? href.replace(/^([^?#]*)(\?[^#]*)?/, (_, p, q) => `${p}${q ? `${q}&` : "?"}lang=he`) : href);

export function LLink({ href, ...p }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  return <Link href={withLang(href, useLang().lang)} {...p} />;
}

export function LangButton({ className = "" }: { className?: string }) {
  const { lang, setLang, t } = useLang();
  const other = lang === "he" ? "en" : "he";
  return (
    <button type="button" onClick={() => setLang(other)} aria-label={t("lang.switchAria")} className={`pill min-w-11 !px-3 text-sm hover:bg-ink/10 ${className}`}>
      <span lang={other}>{t("lang.switch")}</span>
    </button>
  );
}
