import type { Metadata } from "next";
import { Problem } from "@/components/problem";
import { library } from "@/lib/library";
import { voicesOf } from "@/lib/voices";
export const metadata: Metadata = { title: "The problem" };
export default async function Page() {
  const { cards, reports } = await library();
  const by = new Map(reports.map((r) => [r.gameId, r]));
  const voices = await Promise.all(cards.map((c) => voicesOf(by.get(c.game.id)!)));
  // The same real review the demo opens with.
  const all = voices.flatMap((list, g) => list.map((v) => ({ v, game: cards[g].game.name })));
  const pick = all.find(({ v }) => v.reason && v.text.length >= 50 && v.text.length <= 110 && /uninstall|delet|quit/i.test(v.text)) ?? all[0];
  return <Problem quote={pick?.v.text ?? ""} game={pick?.game ?? ""} games={cards.length} reviews={cards.reduce((n, c) => n + c.reviews, 0)} leaving={all.length} />;
}
