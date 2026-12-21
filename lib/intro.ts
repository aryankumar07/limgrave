export const PRELOADER_KEY = "preloaded";
/** Any URL with ?intro replays the intro on every load (for testing). */
export const INTRO_PARAM = "intro";
const EVENT = "intro:done";

let done = false;

/** `forced` (?intro in the URL) overrides the once-per-session flag, never reduced motion. */
export function shouldShowPreloader(sessionFlag: string | null, reducedMotion: boolean, forced = false): boolean {
  return (sessionFlag !== "1" || forced) && !reducedMotion;
}

/** Whether the URL's query asks to replay the intro (?intro, with or without a value). */
export function introForced(search: string): boolean {
  return new URLSearchParams(search).has(INTRO_PARAM);
}

/** Inline-script mirror of introForced. */
const introForcedJs = `new URLSearchParams(location.search).has(${JSON.stringify(INTRO_PARAM)})`;

/**
 * Runs in <head> before first paint: marks <html data-preloading> so CSS shows
 * the preloader overlay from the very first frame. Mirrors shouldShowPreloader and
 * introForced (?intro replays the intro even when the session flag is set).
 * Fail-safes that don't depend on the JS bundle: the overlay is dropped after 4s
 * (window.__preloaderTimer; the app cancels it on hydration and runs its own, see
 * cancelGateOverlayTimer), and if the app hasn't hydrated by 6s the JS-only hidden states (html[data-js])
 * are dropped so all content shows.
 */
export const preloaderGateScript = `(function(){try{var f=null;try{f=sessionStorage.getItem(${JSON.stringify(
  PRELOADER_KEY,
)})}catch(e){}var r=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;var q=false;try{q=${introForcedJs}}catch(e){}var d=document.documentElement;if((f!=='1'||q)&&!r){d.dataset.preloading='1';window.__preloaderTimer=setTimeout(function(){delete d.dataset.preloading},4000)}setTimeout(function(){if(!window.__hydrated)delete d.dataset.js},6000)}catch(e){}})();`;

/** Signals that the preloader (or its absence) is finished. Idempotent. */
export function markIntroDone(): void {
  if (done) return;
  done = true;
  window.dispatchEvent(new Event(EVENT));
}

/** Calls cb once the intro is done (immediately if it already is). Returns an unsubscribe. */
export function onIntroDone(cb: () => void): () => void {
  if (done) {
    cb();
    return () => {};
  }
  const handler = () => cb();
  window.addEventListener(EVENT, handler, { once: true });
  return () => window.removeEventListener(EVENT, handler);
}

export function resetIntroForTests(): void {
  done = false;
}

/** Called once the app has hydrated; undoes the 6s no-JS fallback if it already fired. */
export function markHydrated(): void {
  (window as unknown as { __hydrated?: boolean }).__hydrated = true;
  document.documentElement.dataset.js = "1";
}

/**
 * Called on hydration by the preloader: cancels the gate script's 4s overlay timer (it counts from
 * first paint) so a slow hydration can't cut the animation short; the preloader's own fail-safe,
 * counted from hydration, takes over.
 */
export function cancelGateOverlayTimer(): void {
  clearTimeout((window as unknown as { __preloaderTimer?: number }).__preloaderTimer);
}
