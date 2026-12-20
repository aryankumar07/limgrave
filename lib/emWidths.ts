/** Pixel widths as em at `fontSizePx`, so locked letter widths scale with the font. */
export function emWidths(widthsPx: number[], fontSizePx: number): string[] {
  return widthsPx.map((w) => `${(w / fontSizePx).toFixed(4)}em`);
}
