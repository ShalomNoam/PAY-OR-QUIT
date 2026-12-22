"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Key } from "@/i18n";
import type { StoreApp } from "@/lib/stores";
import { keepView, type GameView } from "@/lib/game-view";
import type { LibraryCard } from "@/lib/types";
import { LLink, useLang, withLang } from "./lang";
import { Steps, type Prog } from "./progress";
import { postSse, RequestError } from "./sse-client";
import { Arrow, GameIcon } from "./ui";

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export function Search({ cards }: { cards: LibraryCard[] }) {
  const { t } = useLang();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [found, setFound] = useState<{ q: string; results: StoreApp[]; failed: string[] } | null>(null);
  const [job, setJob] = useState<{ app: StoreApp; at: Prog; error?: { code: string; vars: Record<string, string | number> } } | null>(null);
  const alive = useRef(true);
  const term = q.trim();
  const local = term.length > 1 ? cards.filter((c) => norm(c.game.name).includes(norm(term))).slice(0, 4) : [];

  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);
  useEffect(() => {
    if (term.length < 3) return;
    const ctl = new AbortController();
    const id = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctl.signal });
        const j = await r.json();
        setFound({ q: term, results: j.results ?? [], failed: j.failed ?? ["play", "appstore"] });
      } catch {
        if (!ctl.signal.aborted) setFound({ q: term, results: [], failed: ["play", "appstore"] });
      }
    }, 450);
    return () => (clearTimeout(id), ctl.abort());
  }, [term]);

  async function analyze(app: StoreApp) {
    setJob({ app, at: { step: "fetch" } });
    try {
      await postSse("/api/analyze", { platform: app.platform, storeId: app.storeId }, (e) => {
        if (!alive.current) return;
        if (e.event === "done") {
          setJob({ app, at: { step: "done" } });
          const { gameId, view } = e.data as { gameId: string; view?: GameView };
          if (view) keepView(view);
          router.push(withLang(`/game/${view ? "new" : gameId}`, document.documentElement.lang === "he" ? "he" : "en"));
        } else setJob({ app, at: e.data as Prog });
      });
    } catch (e) {
      setJob({ app, at: { step: "fetch" }, error: e instanceof RequestError ? { code: e.code, vars: e.vars } : { code: "generic", vars: {} } });
    }
  }
  const ready = found?.q === term ? found : null;

  return (
    <div className="card !p-4 shadow-[0_12px_40px_rgb(23_24_28/0.12)] sm:!p-6">
      <label htmlFor="q" className="sr-only">{t("search.label")}</label>
      <div className="flex items-center gap-3 rounded-full border-2 border-ink px-5 focus-within:ring-4 focus-within:ring-pay">
        <svg viewBox="0 0 20 20" className="size-5 shrink-0" aria-hidden="true"><path d="M13.500 13.500 18 18M15 8.500a6.500 6.500 0 1 1-13 0 6.500 6.500 0 0 1 13 0z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
        <input id="q" type="search" dir="auto" autoComplete="off" value={q} onChange={(e) => { setQ(e.target.value); setJob(null); }} placeholder={t("search.placeholder")} className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none sm:text-lg" />
      </div>
      {job ? (
        <div className="p-3 pt-5">
          <p className="mb-3 flex items-center gap-3 font-semibold"><GameIcon game={job.app} size={40} /><bdi>{job.app.name}</bdi></p>
          {job.error ? (
            <div role="alert"><p>{t(`err.${job.error.code}` as Key, job.error.vars)}</p>{!job.error.code.startsWith("limit") && <button type="button" onClick={() => analyze(job.app)} className="pill mt-3 bg-ink text-white">{t("err.retry")}</button>}</div>
          ) : <Steps steps={["fetch", "classify", "report"]} at={job.at} />}
        </div>
      ) : term.length > 1 && (
        <div className="pt-4" aria-live="polite">
          {local.length > 0 && <Group title={t("search.library")}>{local.map((c) => (
            <li key={c.game.id}><LLink href={`/game/${c.game.id}`} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-canvas"><GameIcon game={c.game} size={44} /><span className="me-auto font-semibold"><bdi>{c.game.name}</bdi></span><Arrow /></LLink></li>
          ))}</Group>}
          {term.length > 2 && <Group title={t("search.stores")}>
            {!ready && <li className="p-2 text-muted">{t("search.searching")}</li>}
            {ready?.results.map((a) => (
              <li key={a.platform + a.storeId} className="flex flex-wrap items-center gap-3 p-2">
                <GameIcon game={a} size={44} />
                <div className="min-w-0 flex-1 basis-40"><p className="truncate font-semibold"><bdi>{a.name}</bdi></p><p className="truncate text-sm text-muted"><bdi>{a.platform === "play" ? "Google Play" : "App Store"}</bdi> · <bdi>{a.publisher}</bdi></p></div>
                <button type="button" onClick={() => analyze(a)} className="pill bg-ink text-sm text-white">{t("search.analyze")}</button>
              </li>
            ))}
            {ready?.failed.map((f) => <li key={f} className="p-2 text-sm text-muted">{t("search.storeDown", { store: f === "play" ? "Google Play" : "App Store" })}</li>)}
            {ready && !ready.results.length && !ready.failed.length && !local.length && <li className="p-2 text-muted">{t("search.none", { q: term })}</li>}
          </Group>}
        </div>
      )}
    </div>
  );
}
const Group = ({ title, children }: { title: string; children: React.ReactNode }) => <div className="mt-2"><p className="px-2 text-sm font-semibold text-muted">{title}</p><ul className="mt-1">{children}</ul></div>;
