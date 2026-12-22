import type { Metadata } from "next";
import { Intro } from "@/components/intro";
import { library } from "@/lib/library";
import { voicesOf } from "@/lib/voices";

export const metadata: Metadata = { title: { absolute: "Pay or Quit" }, description: "Why do players quit mobile games? A live demo built on 50,000 public store reviews." };

/** The landing page: what the project is, and links into it. */
export default async function Page() {
  const { cards, reports } = await library();
  const leaving = (await Promise.all(reports.map(voicesOf))).reduce((n, v) => n + v.length, 0);
  return <Intro games={cards.length} reviews={cards.reduce((n, c) => n + c.reviews, 0)} leaving={leaving} />;
}
