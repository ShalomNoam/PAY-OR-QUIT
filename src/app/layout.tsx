import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Heebo, Inter, Rubik } from "next/font/google";
import { headers } from "next/headers";
import { Chat } from "@/components/chat";
import { FeaturesProvider } from "@/components/features";
import { LangProvider } from "@/components/lang";
import { ScrollFx } from "@/components/motion";
import { Footer, Header, SkipLink } from "@/components/shell";
import { aiEnabled } from "@/lib/ai/client";
import { featuresOf } from "@/lib/features";
import { library } from "@/lib/library";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const rubik = Rubik({ variable: "--font-rubik", subsets: ["hebrew", "latin"] });
const heebo = Heebo({ variable: "--font-heebo", subsets: ["hebrew", "latin"] });

export const metadata: Metadata = {
  title: { default: "Pay or Quit", template: "%s | Pay or Quit" },
  description: "See what players say drives them away from mobile games, how every update changed it, and what to test next.",
};
export const viewport: Viewport = { themeColor: "#1c1730" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = (await headers()).get("x-lang") === "he" ? "he" : "en";
  const { cards } = await library();
  return (
    <html lang={lang} dir={lang === "he" ? "rtl" : "ltr"} suppressHydrationWarning className={`${bricolage.variable} ${inter.variable} ${rubik.variable} ${heebo.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <LangProvider initial={lang}>
          <SkipLink />
          <ScrollFx />
          <Header />
          <FeaturesProvider value={featuresOf(process.env)}><main id="main" className="flex-1">{children}</main></FeaturesProvider>
          <Footer preview={cards.some((c) => c.engine === "rules")} />
          {aiEnabled() && <Chat names={Object.fromEntries(cards.map((c) => [c.game.id, c.game.name]))} />}
        </LangProvider>
      </body>
    </html>
  );
}
