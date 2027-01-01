/** Text fitting for the card. No canvas in here: the caller passes in how wide a text is at 100px. */

/** Width of a text at a font size of 100. */
export type Measure = (text: string) => number;

const letters = new Intl.Segmenter(undefined, { granularity: "grapheme" });
/** What a reader counts as one character: an emoji family or a Bangla cluster is one. */
export const graphemes = (text: string) => Array.from(letters.segment(text), (s) => s.segment);

/** Cuts a typed text to `max` characters. Line breaks become spaces, and invisible direction marks that could scramble the card go. */
export function clip(text: string, max: number): string {
  const plain = text.replace(/[\u202a-\u202e\u2066-\u2069]/g, "").replace(/\s/g, " ").replace(/\p{Cc}/gu, "").replace(/^ +/, "");
  return graphemes(plain).slice(0, max).join("");
}

/** The largest size that fits. Below `min` the text is cut instead, so it can never be unreadable or run off the card. */
export function fitText(text: string, width: number, max: number, min: number, measure: Measure): { text: string; size: number } {
  const size = Math.min(max, (width / Math.max(measure(text), 0.01)) * 100);
  if (size >= min) return { text, size };
  const parts = graphemes(text);
  while (parts.length > 1 && (measure(`${parts.join("").trimEnd()}…`) * min) / 100 > width) parts.pop();
  return { text: `${parts.join("").trimEnd()}…`, size: min };
}

/** Joined scripts such as Arabic and Bangla break apart when letters are spaced, so only plain Latin text is tightened. */
export const canSpace = (text: string) => /^[\u0020-\u024f\u2010-\u2026\u20ac\u2212]*$/.test(text);

/** Latin words are set in capitals, like every headline here. Other scripts stay as typed. */
export const loud = (text: string) => (canSpace(text) ? text.toLocaleUpperCase("en") : text);
