const MAX_WORDS = 4;

/** Splits text into lines of at most 4 words, spread evenly so no line is left with a stray word. */
export function splitLines(text: string): string[] {
  const words = text.trim().split(/\s+/);
  const count = Math.ceil(words.length / MAX_WORDS);
  const base = Math.floor(words.length / count);
  const longer = words.length % count;
  let at = 0;
  return Array.from({ length: count }, (_, i) => {
    const start = at;
    at += base + (i < longer ? 1 : 0);
    return words.slice(start, at).join(" ");
  });
}
