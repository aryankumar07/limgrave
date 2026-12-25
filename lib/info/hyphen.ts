/** Where an English word may be split across lines. Simple rules rather than a dictionary: they skip
 *  some valid places, and rarely pick an unusual one. */

const VOWEL = /[aeiouy]/i;
const CONSONANT = /[bcdfghjklmnpqrstvwxz]/i;
/** Consonant pairs that sound as one or start a syllable together. */
const TOGETHER = /^(th|ch|sh|ph|wh|gh|ck|qu|[bcfgps]l|[bcdfgpt]r|s[ckmnptw]|tw|dg|ng)$/i;
const ENDINGS = /(tion|sion|ment|ness|less|ship|ture|tive|able|thing|ing)(s|ly)?$/i;
/** Endings too weak to carry a consonant over on their own: not "experien-ces", but "bet-ter". */
const WEAK = /^[^aeiou](e|es|ed|er|ers)$/i;
const STARTS = /^(inter|over|under|multi|proto|type)/i;
/** Letters that must stay together on either side. */
const MIN = 3;

/** Indexes at which `word` (which may carry punctuation) can be split, in order. */
export function hyphenPoints(word: string): number[] {
  const own = word.indexOf("-") + 1;
  if (own > 1 && own < word.length) return [own];
  const from = word.search(/[a-z]/i);
  const letters = word.slice(from).match(/^[a-z]+/i)?.[0] ?? "";
  if (from < 0 || letters.length < MIN * 2) return [];

  const points = new Set<number>();
  const ending = letters.match(ENDINGS);
  const start = letters.match(STARTS);
  const stem = ending ? ending.index! : letters.length;
  const doubled = ending?.[1].toLowerCase() === "ing" && letters[stem - 1] === letters[stem - 2];
  if (ending) points.add(doubled ? stem - 1 : stem);
  if (start) points.add(start[0].length);
  // Between two consonants that stand between vowels: "web-sites", "pen-dent".
  for (let i = 2; i < stem - 1; i++) {
    const pair = letters.slice(i - 1, i + 1);
    const between = VOWEL.test(letters[i - 2]) && VOWEL.test(letters[i + 1]);
    const weak = WEAK.test(letters.slice(i)) && pair[0] !== pair[1];
    if (between && !weak && CONSONANT.test(pair[0]) && CONSONANT.test(pair[1]) && !TOGETHER.test(pair)) points.add(i);
  }
  return [...points]
    .filter((i) => i >= MIN && letters.length - i >= MIN && VOWEL.test(letters.slice(0, i)) && VOWEL.test(letters.slice(i)))
    .sort((a, b) => a - b)
    .map((i) => i + from);
}
