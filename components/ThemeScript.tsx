import { themeInitScript } from "@/lib/theme";

/** Inline, render-blocking script: sets <html data-theme> before first paint. */
export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />;
}
