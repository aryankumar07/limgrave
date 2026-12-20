const DRAG_CLICK_GUARD = 6; // px of pointer travel before a release stops counting as a click
const MIN_TILES = 12;
const COLS = 4;

/** Block the click that ends a drag, but never a keyboard activation (detail === 0). */
export function shouldBlockClick(dragged: number, detail: number): boolean {
  return detail !== 0 && dragged > DRAG_CLICK_GUARD;
}

/**
 * Project index for each tile on the canvas. Few projects (or a count that leaves a
 * partial row) are repeated so the explore pattern is always whole rows of 4, ≥ 12 tiles.
 */
export function tileSources(n: number): number[] {
  if (n <= 0) return [];
  const total = Math.max(MIN_TILES, Math.ceil(n / COLS) * COLS);
  return Array.from({ length: total }, (_, i) => i % n);
}
