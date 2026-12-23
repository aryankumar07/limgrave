import type { Metadata } from "next";
import "@/lib/fonts";
import "lenis/dist/lenis.css";
import "./globals.css";
import { ThemeScript } from "@/components/ThemeScript";
import { Header } from "@/components/header/Header";
import { Preloader } from "@/components/Preloader";
import { ClickCuts } from "@/components/motion/ClickCuts";
import { RollFaces } from "@/components/motion/RollFaces";
import { SiteCursor } from "@/components/cursor";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: `${site.name} — ${site.tagline}`,
  description: `Portfolio of ${site.name}: ${site.tagline.toLowerCase()}.`,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>
        <Preloader greetings={site.greetings} />
        <Header />
        {children}
        <ClickCuts />
        <RollFaces />
        <SiteCursor />
      </body>
    </html>
  );
}
