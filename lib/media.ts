import { useSyncExternalStore } from "react";

const REDUCED = "(prefers-reduced-motion: reduce)";
const FINE = "(hover: hover) and (pointer: fine) and (min-width: 768px)";

function matches(query: string): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia(query).matches;
}

export function prefersReducedMotion(): boolean {
  return matches(REDUCED);
}

/** A mouse/trackpad on a screen at least 768px wide: where cursor effects run. */
export function isFinePointerDesktop(): boolean {
  return matches(FINE);
}

function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", cb);
      return () => mql.removeEventListener("change", cb);
    },
    () => matches(query),
    () => false,
  );
}

export function usePrefersReducedMotion(): boolean {
  return useMedia(REDUCED);
}

export function useFinePointerDesktop(): boolean {
  return useMedia(FINE);
}
