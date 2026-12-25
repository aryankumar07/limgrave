/** How much of the last section of a page is on the screen, from 0 to 1 (at the end of the page). */
export function progressOf(section: HTMLElement): number {
  const { top, height } = section.getBoundingClientRect();
  return Math.min(1, Math.max(0, (window.innerHeight - top) / height));
}
