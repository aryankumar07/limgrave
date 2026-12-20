export const THEME_PROPS = ["--bg", "--fg", "--fg-2", "--fg-3"] as const;

export function themeVars(bg: string, fg: string): Record<(typeof THEME_PROPS)[number], string> {
  return {
    "--bg": bg,
    "--fg": fg,
    "--fg-2": `color-mix(in srgb, ${fg} 65%, ${bg})`,
    "--fg-3": `color-mix(in srgb, ${fg} 35%, ${bg})`,
  };
}

/** Inline, pre-paint version for direct loads (client navigations use <ProjectTheme>). */
export function themeScript(bg: string, fg: string): string {
  const vars = themeVars(bg, fg);
  return `(function(){var s=document.documentElement.style;${Object.entries(vars)
    .map(([k, v]) => `s.setProperty(${JSON.stringify(k)},${JSON.stringify(v)});`)
    .join("")}})();`;
}
