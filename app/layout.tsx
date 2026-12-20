import type { Metadata } from "next";
import "@/lib/fonts";
import "lenis/dist/lenis.css";
import "./globals.css";
import { ThemeScript } from "@/components/ThemeScript";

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
      <body>{children}</body>
    </html>
  );
}
