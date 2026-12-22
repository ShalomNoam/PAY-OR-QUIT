import type { Metadata } from "next";
import { Compare } from "@/components/compare";
import { library } from "@/lib/library";
import { voicesOf } from "@/lib/voices";
export const metadata: Metadata = { title: "Compare" };
const PAIR = ["words-with-friends", "scrabble-go"];
export default async function Page({ searchParams }: PageProps<"/compare">) {
  const q = await searchParams;
  const { cards, reports } = await library();
  const side = async (v: string | string[] | undefined, d: string) => {
    const id = typeof v === "string" && v ? v : d;
    const card = cards.find((c) => c.game.id === id);
    const report = reports.find((r) => r.gameId === id);
    return card && report ? { game: card.game, reviews: report.counts.reviews, voices: await voicesOf(report) } : null;
  };
  return <Compare options={cards.map((c) => ({ id: c.game.id, name: c.game.name }))} a={await side(q.a, PAIR[0])} b={await side(q.b, PAIR[1])} />;
}
