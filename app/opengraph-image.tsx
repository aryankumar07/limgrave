import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "tarnished";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const svg = await readFile(join(process.cwd(), "assets/og.svg"), "base64");

/** The share image of every page: assets/og.svg as a PNG, since social sites don't accept SVG. */
export default function Image() {
  return new ImageResponse(<img src={`data:image/svg+xml;base64,${svg}`} alt="" {...size} />, size);
}
