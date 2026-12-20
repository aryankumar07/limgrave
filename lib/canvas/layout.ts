export type View = "explore" | "grid" | "list";
export type Viewport = { w: number; h: number; mobile: boolean };
/** Media box top-left in world px; `row` is the layout row (grid order), `plane` the parallax depth. */
export type Slot = { x: number; y: number; w: number; h: number; plane: 0 | 1 | 2 | 3; row: number };
export type Layout = { slots: Slot[]; period: { x: number; y: number } };

/** Height reserved under each media box for its caption (title + tags). */
export const CAPTION_H = 48;
/** Extra period beyond viewport + tile so parallax drift (±24px) never shows a tile wrapping. */
export const PARALLAX_MARGIN = 48;
const HEADER_SPACE = 96;

/** Value in [-period/2, period/2); identity when period is 0. */
export function wrap(v: number, period: number): number {
  if (!period) return v;
  const h = period / 2;
  return ((((v + h) % period) + period) % period) - h;
}

/**
 * Screen position of a slot after scrolling by `offset`, wrapped so its centre stays
 * within half a period of the viewport centre. With period ≥ viewSize + size, a tile
 * leaving one edge re-enters on the other while still off-screen.
 */
export function wrapRange(slotPos: number, offset: number, period: number, viewSize: number, size: number): number {
  const p = slotPos + offset;
  if (!period) return p;
  const c = p + size / 2 - viewSize / 2;
  return viewSize / 2 + wrap(c, period) - size / 2;
}

/** Deterministic 0..1 noise per index (stable layouts between renders). */
function hash(i: number): number {
  const s = Math.sin((i + 1) * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

const plane = (i: number) => (i % 4) as Slot["plane"];

export function exploreLayout(aspects: number[], vp: Viewport): Layout {
  const n = aspects.length;
  const cols = 4;
  const rows = Math.ceil(n / cols);
  const w = Math.min(300, Math.max(160, vp.w * 0.16));
  const heights = aspects.map((a) => w / a);
  const maxH = Math.max(...heights) + CAPTION_H;
  const colPitch = Math.max(w * 1.8, (vp.w + w + PARALLAX_MARGIN) / cols + 1);
  const rowPitch = Math.max(maxH + 90, (vp.h + maxH + PARALLAX_MARGIN) / rows + 1);
  const period = { x: cols * colPitch, y: rows * rowPitch };
  const stagger = [0, 0.35, 0.12, 0.5];
  const jx = 0.08 * (colPitch - w);
  const jy = 0.08 * rowPitch;
  const x0 = vp.w / 2 - period.x / 2;
  const y0 = vp.h / 2 - period.y / 2;
  const slots = aspects.map((_, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const h = heights[i];
    return {
      x: x0 + col * colPitch + (colPitch - w) / 2 + (hash(i) * 2 - 1) * jx,
      y: y0 + (row + stagger[col]) * rowPitch + (rowPitch - h - CAPTION_H) / 2 + (hash(i + 99) * 2 - 1) * jy,
      w,
      h,
      plane: plane(i),
      row,
    };
  });
  return { slots, period };
}

export function gridLayout(aspects: number[], vp: Viewport): Layout {
  const cols = vp.w < 768 ? 2 : vp.w < 1280 ? 3 : 4;
  const margin = vp.mobile ? 16 : 24;
  const gap = vp.mobile ? 24 : 48;
  const colW = Math.min(360, (vp.w - margin * 2 - gap * (cols - 1)) / cols);
  const total = cols * colW + (cols - 1) * gap;
  const x0 = (vp.w - total) / 2;
  const rows = Math.ceil(aspects.length / cols);
  const heights = aspects.map((a) => colW / a);
  const rowH: number[] = [];
  for (let r = 0; r < rows; r++) {
    const inRow = heights.slice(r * cols, r * cols + cols);
    rowH.push(Math.max(...inRow) + CAPTION_H + gap);
  }
  const rowTop: number[] = [];
  rowH.reduce((acc, h, r) => ((rowTop[r] = acc), acc + h), HEADER_SPACE);
  const slots = aspects.map((_, i) => {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const h = heights[i];
    const mediaMax = rowH[row] - CAPTION_H - gap;
    return { x: x0 + col * (colW + gap), y: rowTop[row] + (mediaMax - h) / 2, w: colW, h, plane: plane(i), row };
  });
  const sum = rowH.reduce((a, b) => a + b, 0);
  return { slots, period: { x: 0, y: Math.max(sum, vp.h + Math.max(...rowH) + PARALLAX_MARGIN + 1) } };
}

export function listLayout(aspects: number[], vp: Viewport): Layout {
  if (vp.mobile) {
    const w = vp.w * 0.78;
    const gap = 32;
    let y = HEADER_SPACE;
    const slots = aspects.map((a, i) => {
      const h = w / a;
      const s = { x: (vp.w - w) / 2, y, w, h, plane: plane(i), row: i };
      y += h + CAPTION_H + gap;
      return s;
    });
    const maxH = Math.max(...slots.map((s) => s.h)) + CAPTION_H;
    return { slots, period: { x: 0, y: Math.max(y - HEADER_SPACE, vp.h + maxH + PARALLAX_MARGIN + 1) } };
  }
  const h = vp.h * 0.42;
  const gap = 40;
  let x = gap;
  const slots = aspects.map((a, i) => {
    const w = h * a;
    const s = { x, y: (vp.h - h - CAPTION_H) / 2, w, h, plane: plane(i), row: 0 };
    x += w + gap;
    return s;
  });
  const maxW = Math.max(...slots.map((s) => s.w));
  return { slots, period: { x: Math.max(x - gap, vp.w + maxW + PARALLAX_MARGIN + 1), y: 0 } };
}

export const LAYOUTS: Record<View, (aspects: number[], vp: Viewport) => Layout> = {
  explore: exploreLayout,
  grid: gridLayout,
  list: listLayout,
};

/**
 * Offset that centres `slot` in the viewport, reached by the shortest wrapped move
 * from `from`. Axes with no period (no wrapping) are left unchanged.
 */
export function centreOffset(slot: Slot, layout: Layout, from: { x: number; y: number }, vp: Viewport) {
  const axis = (pos: number, off: number, period: number, view: number, size: number) => {
    if (!period) return off;
    const now = wrapRange(pos, off, period, view, size);
    return off + view / 2 - (now + size / 2);
  };
  return {
    x: axis(slot.x, from.x, layout.period.x, vp.w, slot.w),
    y: axis(slot.y, from.y, layout.period.y, vp.h, slot.h + CAPTION_H),
  };
}
