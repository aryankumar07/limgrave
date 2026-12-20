export const PRELOADER_KEY = "preloaded";
const EVENT = "intro:done";

let done = false;

export function shouldShowPreloader(sessionFlag: string | null, reducedMotion: boolean): boolean {
  return sessionFlag !== "1" && !reducedMotion;
}

/**
 * Runs in <head> before first paint: marks <html data-preloading> so CSS shows
 * the preloader overlay from the very first frame. Mirrors shouldShowPreloader.
 */
export const preloaderGateScript = `(function(){try{var f=null;try{f=sessionStorage.getItem(${JSON.stringify(
  PRELOADER_KEY,
)})}catch(e){}var r=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;if(f!=='1'&&!r)document.documentElement.dataset.preloading='1'}catch(e){}})();`;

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
