type Rgb = [number, number, number];

/** 4×4 Bayer matrix: the order in which the dots of a cell fill up as an area gets brighter. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Darkest and brightest areas stop just short of solid colour, so a few dots show everywhere. */
const FLOOR = 0.04;

function hexToRgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

const luma = ([r, g, b]: Rgb) => 0.299 * r + 0.587 * g + 0.114 * b;

/** Four colours from dark to light: the theme's dark one, its accent, a tone between accent and light, light. */
export function ditherPalette(theme: { bg: string; fg: string; accent: string }): Rgb[] {
  const [dark, light] = [hexToRgb(theme.bg), hexToRgb(theme.fg)].sort((a, b) => luma(a) - luma(b));
  const accent = hexToRgb(theme.accent);
  const between = accent.map((v, i) => Math.round((v + light[i]) / 2)) as Rgb;
  return [dark, accent, between, light];
}

/** Turns RGBA pixels, in place, into a dot pattern of the given colours (ordered from dark to light). */
export function dither(px: Uint8ClampedArray, width: number, colors: Rgb[]): void {
  const values = Array.from({ length: px.length / 4 }, (_, i) => luma([px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]));
  // Stretch the image to the full range, leaving out the most extreme 2% at each end.
  const sorted = Float32Array.from(values).sort();
  let min = sorted[Math.floor(sorted.length * 0.02)];
  let max = sorted[Math.ceil(sorted.length * 0.98) - 1];
  if (max - min < 1) [min, max] = [0, 255];
  const top = colors.length - 1;
  values.forEach((v, i) => {
    const t = Math.min(1, Math.max(0, (v - min) / (max - min)));
    const contrast = t * t * (3 - 2 * t);
    // The whole part picks a colour, the rest how many dots of the next one are mixed in.
    const level = Math.min(top - FLOOR, Math.max(FLOOR, contrast * top));
    const base = Math.floor(level);
    const threshold = (BAYER[(Math.floor(i / width) % 4) * 4 + ((i % width) % 4)] + 0.5) / 16;
    px.set(colors[level - base > threshold ? base + 1 : base], i * 4);
  });
}

type Point = { x: number; y: number };

/** Raises the strength of the dots along the way from a to b: full near it, down to 0 at `radius`. */
export function brush(strength: Float32Array, width: number, a: Point, b: Point, radius: number): void {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const length2 = dx * dx + dy * dy || 1;
  for (let i = 0; i < strength.length; i++) {
    const [x, y] = [(i % width) - a.x, Math.floor(i / width) - a.y];
    const along = Math.min(1, Math.max(0, (x * dx + y * dy) / length2));
    const distance = Math.hypot(x - along * dx, y - along * dy);
    strength[i] = Math.max(strength[i], Math.min(1, 2 * (1 - distance / radius)));
  }
}

/** Shows each dot fully or not at all: the stronger an area, the more of its dots. */
export function dissolve(px: Uint8ClampedArray, width: number, strength: Float32Array): void {
  strength.forEach((s, i) => {
    // Rows and columns swapped, so this pattern does not line up with the one of the colours.
    const threshold = (BAYER[((i % width) % 4) * 4 + (Math.floor(i / width) % 4)] + 0.5) / 16;
    px[i * 4 + 3] = s > threshold ? 255 : 0;
  });
}
