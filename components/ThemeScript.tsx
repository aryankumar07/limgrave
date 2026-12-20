import { preloaderGateScript } from "@/lib/intro";
import { themeInitScript } from "@/lib/theme";

/** Inline, render-blocking scripts: theme + preloader gate, applied before first paint. */
export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: themeInitScript + preloaderGateScript }} />;
}
