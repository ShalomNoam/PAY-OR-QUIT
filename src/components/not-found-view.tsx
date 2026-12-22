"use client";
import { LLink, useLang } from "./lang";
export function NotFoundView() {
  const { t } = useLang();
  return <div className="wrap py-24"><h1 className="text-4xl sm:text-6xl">{t("notfound.title")}</h1><LLink href="/demo" className="pill mt-8 bg-ink text-white">{t("notfound.back")}</LLink></div>;
}
export function ErrorView({ retry }: { retry: () => void }) {
  const { t } = useLang();
  return <div className="wrap py-24" role="alert"><h1 className="text-3xl sm:text-5xl">{t("err.generic")}</h1><button type="button" onClick={retry} className="pill mt-8 bg-ink text-white">{t("err.retry")}</button></div>;
}
