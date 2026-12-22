import type { Metadata } from "next";
import { Home } from "@/components/home";
import { library } from "@/lib/library";
import { voicesOf } from "@/lib/voices";
export const metadata: Metadata = { title: "Live demo" };

export default async function Page() {
  const { cards, reports } = await library();
  const by = new Map(reports.map((r) => [r.gameId, r]));
  const voices = await Promise.all(cards.map((c) => voicesOf(by.get(c.game.id)!)));
  // The story opens with one real review: short enough to read at a glance, with a clear reason.
  const all = voices.flatMap((list, g) => list.map((v) => ({ v, game: cards[g].game.name })));
  const fits = (v: (typeof all)[number]["v"]) => v.reason && v.text.length >= 50 && v.text.length <= 110 && /uninstall|delet|quit/i.test(v.text);
  const dot = Math.max(0, all.findIndex(({ v }) => fits(v)));
  return <Home cards={cards} reasons={voices.map((list) => list.map((v) => v.reason))} example={{ dot, text: all[dot]?.v.text ?? "", game: all[dot]?.game ?? "" }} />;
}
