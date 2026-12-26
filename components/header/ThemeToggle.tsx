"use client";
import posthog from "posthog-js";
import { useSyncExternalStore } from "react";
import { THEME_KEY, type Theme } from "@/lib/theme";

function subscribe(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}
const read = () => (document.documentElement.dataset.theme as Theme | undefined) ?? null;

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, read, () => null);
  const next: Theme = theme === "dark" ? "light" : "dark";

  function toggle() {
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
    posthog.capture("theme_toggled", { theme: next });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="u-link t-header cursor-pointer"
      data-cursor="link"
      data-cuts-on-click
      data-roll
      aria-label={theme ? `Switch to ${next} theme` : "Switch theme"}
    >
      <span className="roll-label inline-block">
        {theme === null ? "Theme" : theme === "dark" ? "Light" : "Dark"}
      </span>
    </button>
  );
}
