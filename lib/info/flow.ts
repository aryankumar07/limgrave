/** Layout maths of /information: text on full-width lines that jump across a photo's outline. */
import type { RichText } from "@/content/types";

export type Span = [number, number];
export type Box = { x: number; y: number; w: number; h: number };
/** `glue`: no space before it (punctuation after a link). `part`: index in its RichText. */
export type Token = { text: string; glue: boolean; part: number };
/** Widths in em. `breaks`: places to split the word, in order; `head` includes the hyphen. */
export type Measured = { width: number; glue: boolean; breaks?: { head: number; tail: number }[] };
export type Point = { x: number; y: number };
/** Where a word goes; a split one has the index of its break and a place for the rest. */
export type Placed = Point & { cut?: number; tail?: Point };
export type Page = {
  /** Left and right limits of the text, and where its first line starts. */
  area: Span;
  top: number;
  /** Opaque spans (0…1) of each row of the photo, and where the photo stands. */
  outline: Span[][];
  box: Box;
  /** Width of a space in em. */
  space: number;
};

export const MIN_SIZE = 16;
const MAX_SIZE = 96;
const MIN_LEAD = 1.1;
const MAX_LEAD = 1.3;
/** Gaps between text and photo, beside it and above it; wider than the photo's largest shifts. */
export const PAD = 10;
export const PAD_ABOVE = 6;
/** Gaps beside the photo narrower than this many em stay empty; so do dips in it narrower than the second. */
const MIN_GAP_EM = 4;
const MIN_DIP_EM = 8;
/** Widest space (em) that fills a line; beyond it the line keeps normal spaces and leans on the photo. */
const MAX_SPACE_EM = 1.1;
/** Spaces wider than this (em) are worth splitting a word for. */
const LOOSE_SPACE_EM = 0.4;
/** How uneven a line counts that isn't filled; a filled one counts at most about half of this. */
const RAGGED = 1;
/** Alpha above which a pixel belongs to the photo; leaves out the sparsest dots of its rim. */
const OPAQUE = 100;

export function tokenize(text: RichText): Token[] {
  const tokens: Token[] = [];
  let spaced = true;
  text.forEach((item, part) => {
    for (const piece of (typeof item === "string" ? item : item.text).split(/(\s+)/)) {
      if (!piece) continue;
      if (/^\s/.test(piece)) {
        spaced = true;
        continue;
      }
      tokens.push({ text: piece, glue: !spaced, part });
      spaced = false;
    }
  });
  return tokens;
}

export function outlineFromAlpha(rgba: Uint8ClampedArray, w: number, h: number): Span[][] {
  return Array.from({ length: h }, (_, y) => {
    const spans: Span[] = [];
    let start = -1;
    for (let x = 0; x <= w; x++) {
      const opaque = x < w && rgba[(y * w + x) * 4 + 3] > OPAQUE;
      if (opaque && start < 0) start = x;
      if (!opaque && start >= 0) {
        spans.push([start / w, x / w]);
        start = -1;
      }
    }
    return spans;
  });
}

/** `aspect` = height / width. Desktop: the middle of the screen. Phone: full width, below a few lines of text. */
export function photoBox(view: { w: number; h: number }, aspect: number, top: number, phone: boolean): Box {
  if (phone) return { x: 0, y: top + 60, w: view.w, h: view.w * aspect };
  const w = Math.min(view.w * 0.58, ((view.h - top) * 0.6) / aspect);
  const h = w * aspect;
  return { x: (view.w - w) / 2, y: (view.h - h) / 2, w, h };
}

/** The parts of a line (`band`: its top and bottom) that the photo leaves free. */
export function freeSpans(outline: Span[][], box: Box, band: Span, area: Span, pad: number, min: number, padAbove = pad): Span[] {
  const row = (y: number) => ((y - box.y) / box.h) * outline.length;
  const first = Math.max(0, Math.floor(row(band[0] - padAbove)));
  const last = Math.min(outline.length, Math.ceil(row(band[1] + padAbove)));
  const blocked = outline
    .slice(first, Math.max(first, last))
    .flat()
    .map(([a, b]): Span => [box.x + a * box.w - pad, box.x + b * box.w + pad])
    .sort((a, b) => a[0] - b[0]);
  const free: Span[] = [];
  let x = area[0];
  for (const [a, b] of [...blocked, [area[1], area[1]] as Span]) {
    const end = Math.min(a, area[1]);
    if (end - x >= min) free.push([x, end]);
    x = Math.max(x, b);
  }
  return free;
}

/** The part of a line at `y` that its letters fill, from the capitals' top to just below the baseline
 *  (letters like g and y reach into the gap). The rest of the line may cross the photo. */
export function inkBand(y: number, size: number, lead: number): Span {
  return [y + (lead / 2 - 0.42) * size, y + (lead / 2 + 0.38) * size];
}

/**
 * Places every token at font size `size` (px) with line height `lead` (em). `uneven` grows with
 * every line that has wide spaces or isn't filled.
 */
export function flow(
  tokens: Measured[],
  size: number,
  lead: number,
  page: Page,
): { at: Placed[]; bottom: number; uneven: number } {
  const at: Placed[] = [];
  const line = size * lead;
  const space = page.space * size;
  const [first, last] = page.area;
  // A unit is a token plus those glued to it. Only a token on its own is ever split.
  const units: { from: number; to: number; width: number }[] = [];
  tokens.forEach((t, i) => {
    const width = t.width * size;
    if (t.glue && units.length) {
      const unit = units[units.length - 1];
      unit.to = i + 1;
      unit.width += width;
    } else units.push({ from: i, to: i + 1, width });
  });

  let next = 0;
  let uneven = 0;
  /** The rest of a word split at the end of the previous line. */
  let rest: { token: number; width: number } | null = null;
  let y = page.top;
  for (; next < units.length || rest; y += line) {
    const spans = freeSpans(page.outline, page.box, inkBand(y, size, lead), page.area, PAD, MIN_GAP_EM * size, PAD_ABOVE);
    for (const [left, right] of spans) {
      const room = right - left;
      if (left > first && right < last && room < MIN_DIP_EM * size) continue;
      /** What goes on this line: its width, and how to place it once its x is known. */
      const items: { width: number; place: (x: number) => void }[] = [];
      let used = 0;
      const leftOver = (width: number) => room - used - (items.length ? space : 0) - width;
      const add = (width: number, place: (x: number) => void) => {
        used = room - leftOver(width);
        items.push({ width, place });
      };

      const lineY = y;
      if (rest) {
        const { token, width } = rest;
        if (leftOver(width) < 0 && room < last - first) continue;
        add(width, (x) => (at[token].tail = { x, y: lineY }));
        rest = null;
      }
      while (next < units.length) {
        const unit = units[next];
        // A word wider than the whole page can never fit: let it stick out.
        const hopeless = !items.length && room >= last - first && unit.width > room;
        if (leftOver(unit.width) >= 0 || hopeless) {
          add(unit.width, (x) => {
            for (let i = unit.from; i < unit.to; i++) {
              at[i] = { x, y: lineY };
              x += tokens[i].width * size;
            }
          });
          next++;
          continue;
        }
        const gaps = items.length - 1;
        const loose = gaps < 1 || space + (room - used) / gaps > LOOSE_SPACE_EM * size;
        const breaks = unit.to - unit.from === 1 && loose ? (tokens[unit.from].breaks ?? []) : [];
        const cut = breaks.findLastIndex((b) => leftOver(b.head * size) >= 0);
        if (cut >= 0) {
          add(breaks[cut].head * size, (x) => (at[unit.from] = { x, y: lineY, cut }));
          rest = { token: unit.from, width: breaks[cut].tail * size };
          next++;
        }
        break;
      }

      const gaps = items.length - 1;
      const wide = gaps > 0 ? space + (room - used) / gaps : Infinity;
      const ended = next === units.length && !rest;
      const full = !ended && wide <= MAX_SPACE_EM * size;
      if (full) uneven += Math.max(0, wide / size - LOOSE_SPACE_EM) ** 2;
      else if (!ended) uneven += RAGGED;
      // A line that can't be filled leans on the photo, so the outline stays even.
      let x = !full && left === first && right < last ? right - used : left;
      for (const item of items) {
        item.place(x);
        x += item.width + (full ? wide : space);
      }
    }
  }
  return { at, bottom: y, uneven };
}

/**
 * The size and line height that fill the page down to `bottom`. Starts from the largest size that
 * fits; of the sizes up to 10% smaller, picks the one whose lines come out most even.
 */
export function fit(tokens: Measured[], page: Page, bottom: number): { size: number; lead: number } {
  let largest = MAX_SIZE;
  while (largest > MIN_SIZE && flow(tokens, largest, MIN_LEAD, page).bottom > bottom) largest -= 0.5;
  let best = { size: largest, lead: MIN_LEAD, uneven: Infinity };
  for (let size = largest; size >= Math.max(MIN_SIZE, largest * 0.9); size -= 0.25) {
    // The loosest lines that still fit.
    for (let lead = MAX_LEAD; lead > MIN_LEAD - 0.01; lead -= 0.02) {
      const result = flow(tokens, size, lead, page);
      if (result.bottom > bottom) continue;
      if (result.uneven < best.uneven) best = { size, lead, uneven: result.uneven };
      break;
    }
  }
  return { size: best.size, lead: best.lead };
}
