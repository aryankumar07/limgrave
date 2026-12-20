import type { Metadata } from "next";
import "@/lib/fonts";
import "lenis/dist/lenis.css";
import "./globals.css";
import { ThemeScript } from "@/components/ThemeScript";
import { Header } from "@/components/header/Header";
import { Preloader } from "@/components/Preloader";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: "Your Name — Design & Creative Development",
  description: "Portfolio of Your Name.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>
        <Preloader name={site.name} />
        <Header />
        {children}
      </body>
    </html>
  );
}
