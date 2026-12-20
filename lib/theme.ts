export type Theme = "light" | "dark";

export const THEME_KEY = "theme";

export function resolveTheme(stored: string | null, prefersDark: boolean): Theme {
  if (stored === "light" || stored === "dark") return stored;
  return prefersDark ? "dark" : "light";
}

/** Runs before first paint (inlined in <head>); mirrors resolveTheme. */
export const themeInitScript = `(function(){document.documentElement.dataset.js='1';try{var s=null;try{s=localStorage.getItem(${JSON.stringify(
  THEME_KEY,
)})}catch(e){}var d=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.dataset.theme=(s==='light'||s==='dark')?s:(d?'dark':'light')}catch(e){}})();`;
