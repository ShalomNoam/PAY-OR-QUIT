"use client";
import { LangButton, LLink } from "./lang";

/** The bar on the project's own pages: back to the landing page, and the language. */
export function TopBar() {
  return (
    <div className="flex h-16 items-center justify-between gap-4">
      <LLink href="/intro" className="pill border border-ink/20 text-sm"><span className="flip" aria-hidden="true">←</span><span dir="ltr">Pay or Quit</span></LLink>
      <LangButton className="border border-ink/20" />
    </div>
  );
}
