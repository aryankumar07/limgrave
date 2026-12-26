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
  title: `${site.name} — ${site.role}`,
  description: site.descriptions.home,
  metadataBase: new URL(site.url),
  // "./" is the current page. Pages must not set openGraph: it would replace all of this and the image.
  // Next fills in each page's own title and description.
  alternates: { canonical: "./" },
  openGraph: { type: "website", url: "./", siteName: site.name, locale: "en_US" },
  twitter: { card: "summary_large_image" },
  robots: { "max-image-preview": "large" },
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
