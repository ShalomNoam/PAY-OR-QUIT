"use client";
import { VIDEO } from "@/lib/video";
import { LangButton, LLink, useLang } from "./lang";

/** One video in which the project is explained, with a way back and a way into the demo. */
export function VideoPage() {
  const { t } = useLang();
  return (
    <div className="wrap pb-24">
      <div className="flex h-16 items-center justify-between gap-4">
        <LLink href="/" className="pill border border-ink/20 text-sm"><span className="flip" aria-hidden="true">←</span><span dir="ltr">Pay or Quit</span></LLink>
        <LangButton className="border border-ink/20" />
      </div>
      <div className="mx-auto max-w-5xl">
        <h1 className="mt-14 text-[clamp(2.75rem,8vw,5.5rem)] !leading-[0.98] sm:mt-20">{t("video.title")}</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted sm:text-xl">{t("video.lead")}</p>
        <div data-reveal className={`card mt-10 w-full overflow-hidden !p-0 ${VIDEO.src ? "aspect-[1664/1080]" : "aspect-video"}`}>
          {VIDEO.src ? (
            <video src={VIDEO.src} poster={VIDEO.poster} controls playsInline preload="metadata" aria-label={t("video.label")} className="size-full bg-forest object-contain" />
          ) : (
            <div className="grid size-full place-items-center bg-forest p-6 text-center">
              <div>
                <span aria-hidden="true" className="mx-auto grid size-16 place-items-center rounded-full border border-ink/30 sm:size-20">
                  <svg viewBox="0 0 24 24" className="size-7 translate-x-0.5" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                </span>
                <p className="mt-5 text-lg text-muted">{t("video.soon")}</p>
              </div>
            </div>
          )}
        </div>
        <LLink href="/demo" className="mt-8 inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4">{t("video.demo")}<span className="flip" aria-hidden="true">→</span></LLink>
      </div>
    </div>
  );
}
