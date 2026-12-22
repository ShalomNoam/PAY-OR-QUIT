import type { Metadata } from "next";
import { Prd } from "@/components/prd";
export const metadata: Metadata = { title: "PRD" };
export default function Page() {
  return <Prd />;
}
