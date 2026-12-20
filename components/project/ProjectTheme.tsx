"use client";
import { useLayoutEffect } from "react";
import { THEME_PROPS, themeVars } from "@/lib/projectTheme";

/**
 * Applies the project's colours to <html> while the page is visible. Cleanup also runs
 * when <Activity> hides the page, so the colours never leak onto the next page.
 */
export function ProjectTheme({ bg, fg }: { bg: string; fg: string }) {
  useLayoutEffect(() => {
    const style = document.documentElement.style;
    for (const [k, v] of Object.entries(themeVars(bg, fg))) style.setProperty(k, v);
    return () => THEME_PROPS.forEach((k) => style.removeProperty(k));
  }, [bg, fg]);
  return null;
}
