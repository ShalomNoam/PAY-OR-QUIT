"use client";
import { useRouter } from "next/navigation";
import { startTransition } from "react";
import { ErrorView } from "@/components/not-found-view";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  return <ErrorView retry={() => startTransition(() => { router.refresh(); reset(); })} />;
}
