"use client";
import { useParams, usePathname, useSearchParams } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";
import type { Key } from "@/i18n";
import type { Source } from "@/lib/ai/chat";
import { boldRuns } from "@/lib/bold";
import { noCommaVav } from "@/lib/hebrew";
import { LangButton, useLang } from "./lang";
import { postSse, RequestError } from "./sse-client";
import { QuoteMeta, Spark } from "./ui";
import { isProjectPage } from "@/lib/pages";

type Step = { kind: "search" | "facts" | "read"; games: string[]; n?: number };
type Msg = { role: "user" | "assistant"; content: string; sources?: Source[]; step?: Step; error?: boolean; done?: boolean };
const QUESTIONS: Record<"library" | "game" | "compare", Key[]> = {
  library: ["chat.lib1", "chat.lib2", "chat.lib3"],
  game: ["chat.game1", "chat.game2", "chat.game3"],
  compare: ["chat.cmp1", "chat.cmp2", "chat.cmp3"],
};

/** Splits an answer into the part from the reviews, the general part and the follow-up questions. Half-written markers stay hidden. */
export function parts(content: string, done: boolean) {
  const [body, next = ""] = (done ? content : content.replace(/\n?\[[A-Za-z]*$/, "")).split("[Next]");
  const [reviews, ...general] = body.split("[General]");
  return { reviews: reviews.trim(), general: general.join("").trim(), next: next.replaceAll("**", "").split("|").map((x) => x.trim()).filter(Boolean).slice(0, 2) };
}
export const DEFAULT_PAIR = ["words-with-friends", "scrabble-go"];

export function Chat({ names }: { names: Record<string, string> }) {
  const { t, lang } = useLang();
  const path = usePathname();
  const params = useParams<{ id?: string }>();
  const query = useSearchParams();
  const ids = path.startsWith("/game/") && params.id ? [params.id] : path.startsWith("/compare") ? [query.get("a") ?? DEFAULT_PAIR[0], query.get("b") ?? DEFAULT_PAIR[1]] : [];
  const scope = ids.join(",");
  // Game names keep their own direction inside Hebrew text, so "Words!" does not turn into "!Words".
  const [pre, post] = t("chat.about", { x: "\u0000" }).split("\u0000");
  const about = ids.length ? ids.map((i, k) => <Fragment key={i}>{k > 0 && " / "}<bdi>{names[i] ?? i}</bdi></Fragment>) : t("chat.library");
  const dlg = useRef<HTMLDialogElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const ctl = useRef<AbortController | null>(null);
  const [threads, setThreads] = useState<Record<string, Msg[]>>({});
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  const msgs = threads[scope] ?? [];
  const starters = QUESTIONS[ids.length === 2 ? "compare" : ids.length ? "game" : "library"];
  const last = msgs.at(-1);
  const follow = last?.done && !busy ? parts(last.content, true).next : [];
  const hidden = isProjectPage(path);

  useEffect(() => {
    if (msgs.length) end.current?.scrollIntoView({ block: "end" });
  }, [msgs.length, busy]);

  async function ask(q: string) {
    q = q.trim();
    if (!q || busy) return;
    setInput("");
    setBusy(true);
    const history = [...msgs.filter((m) => !m.error && m.content), { role: "user" as const, content: q }].slice(-9);
    while (history[0].role !== "user") history.shift();
    const patch = (f: (m: Msg) => Msg) => setThreads((all) => ({ ...all, [scope]: all[scope].map((m, i) => (i === all[scope].length - 1 ? f(m) : m)) }));
    setThreads((all) => ({ ...all, [scope]: [...(all[scope] ?? []), { role: "user", content: q }, { role: "assistant", content: "" }] }));
    ctl.current = new AbortController();
    try {
      await postSse("/api/chat", { lang, gameIds: ids, messages: history.map(({ role, content }) => ({ role, content })) }, (e) => {
        if (e.event === "step") patch((m) => ({ ...m, step: e.data as Step }));
        if (e.event === "reset") patch((m) => ({ ...m, content: "" }));
        if (e.event === "text") patch((m) => ({ ...m, content: m.content + (e.data as string) }));
        if (e.event === "done") patch((m) => ({ ...m, sources: (e.data as { sources: Source[] }).sources, done: true }));
      }, ctl.current.signal);
    } catch (e) {
      const code = e instanceof RequestError ? e.code : "generic";
      patch((m) => ({ ...m, error: true, content: t(`err.${code}` as Key, e instanceof RequestError ? e.vars : {}) }));
    }
    setBusy(false);
  }

  if (hidden) return null;
  return (
    <>
      {/* Below lg only the icon shows: it sits under the "Read one" button, which leaves room for it (see stage.tsx). */}
      <button type="button" onClick={() => dlg.current?.showModal()} className="pill fixed bottom-3 end-4 z-40 bg-lavender text-ink shadow-[0_6px_24px_rgb(23_24_28/0.25)] max-lg:size-12 max-lg:!px-0">
        <span className="max-lg:sr-only">{t("chat.open")}</span>
        <svg viewBox="0 0 24 24" className="size-5 max-lg:size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 4H4v12h4v4l5-4h7zM8 8.500h8M8 12h5" /></svg>
      </button>
      <dialog ref={dlg} aria-labelledby="chat-title" className="drawer bg-canvas text-ink" onClick={(e) => e.target === e.currentTarget && dlg.current?.close()}>
        <div className="flex h-full flex-col">
          <div className="flex items-center gap-2 bg-lavender px-5 py-3">
            <div className="me-auto min-w-0">
              <h2 id="chat-title" className="flex items-center gap-2 text-xl"><Spark />{t("chat.title")}</h2>
              <p className="line-clamp-2 text-sm leading-tight">{pre}{about}{post}</p>
            </div>
            <LangButton />
            <button type="button" onClick={() => dlg.current?.close()} aria-label={t("chat.close")} className="grid size-11 shrink-0 place-items-center rounded-full text-2xl hover:bg-ink/10"><span aria-hidden="true">×</span></button>
          </div>
          <div className="flex-1 space-y-4 overflow-y-auto p-5" aria-live="polite" aria-busy={busy}>
            {!msgs.length && <p className="text-muted">{t("chat.empty")}</p>}
            {msgs.map((m, i) => m.role === "user"
              ? <p key={i} dir="auto" className="ms-auto w-fit max-w-[85%] rounded-3xl bg-ink px-4 py-2.5 text-white">{m.content}</p>
              : <Answer key={i} m={m} />)}
            <div ref={end} />
          </div>
          <div className="border-t border-line bg-white p-4">
            {(!msgs.length || follow.length > 0) && <div role="group" aria-label={t("chat.ideas")} className="mb-3 flex flex-wrap gap-2">{(msgs.length ? follow : starters.map((k) => t(k))).map((q) => <button key={q} type="button" dir="auto" onClick={() => ask(q)} className="min-h-11 rounded-3xl border border-ink/25 px-4 py-2 text-start text-sm leading-snug hover:bg-canvas">{q}</button>)}</div>}
            <form onSubmit={(e) => { e.preventDefault(); ask(input); }} className="flex gap-2">
              <label htmlFor="chat-input" className="sr-only">{t("chat.input")}</label>
              <input id="chat-input" dir={input ? "auto" : undefined} maxLength={1000} autoComplete="off" value={input} onChange={(e) => setInput(e.target.value)} placeholder={t("chat.placeholder")} className="h-12 min-w-0 flex-1 rounded-full border border-ink/30 px-5 text-base" />
              <button disabled={busy || !input.trim()} className="pill bg-ink text-white disabled:opacity-40">{t("chat.send")}</button>
            </form>
          </div>
        </div>
      </dialog>
    </>
  );
}

function Answer({ m }: { m: Msg }) {
  const { t } = useLang();
  const [open, setOpen] = useState<number | null>(null);
  const { reviews, general } = parts(noCommaVav(m.content), !!m.done);
  const progress = (s?: Step) => {
    if (!s) return t("chat.thinking");
    if (s.kind === "read") return t("chat.read", { n: s.n ?? 0 });
    return s.games.length ? t(`chat.${s.kind}`, { x: s.games.join(", ") }) : t("chat.searchAll");
  };
  if (!reviews && !general) return <p className="text-muted">{progress(m.step)}</p>;
  if (m.error) return <p role="alert" className="rounded-2xl bg-blush p-4">{m.content}</p>;
  const src = m.sources?.find((s) => s.n === open);
  const cites = (s: string) => s.split(/(\[R\d+\])/g).map((part, i) => {
    const n = Number(/^\[R(\d+)\]$/.exec(part)?.[1]);
    if (!n) return <Fragment key={i}>{part}</Fragment>;
    // Numbers that match no review sent by the server are dropped.
    if (m.done && !m.sources?.some((x) => x.n === n)) return null;
    return <button key={i} type="button" disabled={!m.done} aria-expanded={open === n} aria-label={t("chat.cite", { n })} onClick={() => setOpen(open === n ? null : n)} className="num mx-0.5 inline-grid h-6 min-w-6 place-items-center rounded-full bg-lavender px-1.5 align-middle text-xs font-bold aria-expanded:bg-ink aria-expanded:text-white">{n}</button>;
  });
  const rich = (s: string) => boldRuns(s).map((b, i) => (b.bold ? <strong key={i} className="font-semibold">{cites(b.text)}</strong> : <Fragment key={i}>{cites(b.text)}</Fragment>));
  // Consecutive "- " lines become one list; everything else stays a paragraph.
  const write = (body: string) => body.split(/\n{2,}/).filter((b) => b.trim()).map((b, i) => {
    const runs: { list: boolean; lines: string[] }[] = [];
    for (const l of b.split("\n").filter((x) => x.trim())) {
      const list = /^\s*[-•] /.test(l);
      if (runs.at(-1)?.list !== list) runs.push({ list, lines: [] });
      runs.at(-1)!.lines.push(l.replace(/^\s*[-•] /, ""));
    }
    return <div key={i} dir="auto">{runs.map((r, k) => r.list ? <ul key={k} className="list-disc space-y-1 ps-5">{r.lines.map((l, j) => <li key={j}>{rich(l)}</li>)}</ul> : <p key={k} className="whitespace-pre-line">{rich(r.lines.join("\n"))}</p>)}</div>;
  });
  return (
    <div className="space-y-3 rounded-3xl bg-white p-5 leading-relaxed">
      {write(reviews)}
      {general && <div className={`space-y-3 ${reviews ? "border-t border-line pt-3" : ""}`}><p className="text-sm font-semibold text-muted">{t("chat.general")}</p>{write(general)}</div>}
      {src && (
        <figure className="rounded-2xl bg-blush p-4">
          <blockquote lang="en" dir="auto" className="text-sm">{src.text}</blockquote>
          <figcaption className="mt-2"><p className="text-sm font-semibold"><bdi>{src.game}</bdi></p><QuoteMeta q={src} /></figcaption>
        </figure>
      )}
    </div>
  );
}
