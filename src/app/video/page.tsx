import type { Metadata } from "next";
import { VideoPage } from "@/components/video";
export const metadata: Metadata = { title: "Video" };
export default function Page() {
  return <VideoPage />;
}
