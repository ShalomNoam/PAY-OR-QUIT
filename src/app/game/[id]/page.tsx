import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GameReport } from "@/components/game";
import { publicReport } from "@/lib/pipeline";
import { storage } from "@/lib/storage";
import { join, sampleMix } from "@/lib/aggregate";
import { planReviews } from "@/lib/ai/plan";
import { voicesOf } from "@/lib/voices";
export async function generateMetadata({ params }: PageProps<"/game/[id]">): Promise<Metadata> {
  return { title: (await storage().game((await params).id))?.name ?? "Not found" };
}
export default async function Page({ params }: PageProps<"/game/[id]">) {
  const { id } = await params;
  const [game, report] = await Promise.all([storage().game(id), storage().report(id)]);
  if (!game || !report) notFound();
  // The plan was written from a fixed number of reviews. Rebuild that same list to say who is in it.
  const read = report.plan?.read;
  const mix = read ? sampleMix(planReviews(join(...(await Promise.all([storage().reviews(id), storage().classifications(id)]))), read)) : null;
  return <GameReport key={report.builtAt} game={game} report={publicReport(report)} voices={await voicesOf(report)} mix={mix} />;
}
