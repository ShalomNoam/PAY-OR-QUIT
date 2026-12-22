"use client";
import { useSyncExternalStore } from "react";
import { keptView } from "@/lib/game-view";
import { FeaturesProvider } from "./features";
import { GameReport } from "./game";
import { useLang } from "./lang";
import { NotFoundView } from "./not-found-view";

const never = () => () => {};
/** The report of a game that was just analyzed and is not in the library. */
export function NewGame() {
  const { t } = useLang();
  // Undefined on the server, where the tab's storage cannot be read.
  const v = useSyncExternalStore(never, keptView, () => undefined);
  if (v === undefined) return <div className="min-h-[70dvh]" />;
  if (!v) return <NotFoundView />;
  return (
    <>
      <p className="wrap pt-4 text-sm text-muted">{t("new.note", { n: v.report.counts.reviews })}{v.report.engine === "rules" && <> {t("new.rules")}</>}</p>
      {/* The server does not hold these reviews, so it can neither translate nor refresh them. */}
      <FeaturesProvider value={{ translate: false, refresh: false }}><GameReport key={v.report.builtAt} {...v} /></FeaturesProvider>
    </>
  );
}
