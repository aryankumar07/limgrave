import type { Img } from "@/content/types";

/** Placeholder photo from picsum.photos; the seed keeps it stable between builds. */
export function picsum(seed: string, w: number, h: number, alt: string): Img {
  return { src: `https://picsum.photos/seed/${seed}/${w}/${h}`, w, h, alt };
}
