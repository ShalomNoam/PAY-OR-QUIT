"use client";
import { usePathname } from "next/navigation";
import { LangButton, LLink, useLang } from "./lang";
import { isProjectPage } from "@/lib/pages";

export function Header() {
  const { t } = useLang();
  const path = usePathname();
  const links = [["/demo", "nav.home"], ["/compare", "nav.compare"]] as const;
  if (isProjectPage(path)) return null;
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas">
      <div className="wrap flex h-16 items-center gap-1 sm:gap-3">
        <LLink href="/" className="display me-auto flex min-h-11 items-center whitespace-nowrap text-lg sm:text-2xl"><span dir="ltr">Pay <span className="text-muted">or</span> Quit</span></LLink>
        <nav className="flex">
          {links.map(([href, k]) => {
            const on = k === "nav.home" ? path === href || path.startsWith("/game") : path.startsWith(href);
            return <LLink key={k} href={href} aria-current={on ? "page" : undefined} className="grid min-h-11 place-items-center px-2 text-sm font-medium underline-offset-8 hover:underline aria-[current=page]:underline sm:px-3">{t(k)}</LLink>;
          })}
        </nav>
        <LangButton className="border border-ink/20" />
      </div>
    </header>
  );
}
export function SkipLink() {
  const { t } = useLang();
  return <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:bg-white focus:p-4">{t("nav.skip")}</a>;
}
export function Footer({ preview }: { preview: boolean }) {
  const { t } = useLang();
  return <footer className="mt-20 bg-forest pb-28 pt-12 text-muted"><div className="wrap text-sm">{t("footer")}{preview && <p className="mt-2">{t("preview.note")}</p>}</div></footer>;
}
