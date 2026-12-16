// F-030 T022 (ADR-F030-03): how wide each character is in Helvetica, in thousandths of the font size, so the PDF writer can wrap a line
// without a font library. The ASCII values are the standard Helvetica widths (the Adobe core-14 font metrics). A character outside
// ASCII that WinAnsi holds takes the width of a lower-case letter; that only moves where a line breaks, never what it says.
// Bold is wider: the regular width times 1.08 is used, which is a little wider than most bold letters, so a bold line never runs long.

const ASCII_WIDTHS: Record<string, number> = {
  " ": 278, "!": 278, "\"": 355, "#": 556, "$": 556, "%": 889, "&": 667, "'": 191, "(": 333, ")": 333, "*": 389, "+": 584, ",": 278, "-": 333, ".": 278, "/": 278,
  "0": 556, "1": 556, "2": 556, "3": 556, "4": 556, "5": 556, "6": 556, "7": 556, "8": 556, "9": 556, ":": 278, ";": 278, "<": 584, "=": 584, ">": 584, "?": 556, "@": 1015,
  A: 667, B: 667, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722, I: 278, J: 500, K: 667, L: 556, M: 833, N: 722, O: 778, P: 667, Q: 778, R: 722, S: 667, T: 611, U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611,
  "[": 278, "\\": 278, "]": 278, "^": 469, "_": 556, "`": 333,
  a: 556, b: 556, c: 500, d: 556, e: 556, f: 278, g: 556, h: 556, i: 222, j: 222, k: 500, l: 222, m: 833, n: 556, o: 556, p: 556, q: 556, r: 333, s: 500, t: 278, u: 556, v: 500, w: 722, x: 500, y: 500, z: 500,
  "{": 334, "|": 260, "}": 334, "~": 584,
};

/** Widths of the WinAnsi characters above ASCII that the briefing uses most: dashes, quotes, the middle dot and the ellipsis. */
const OTHER_WIDTHS: Record<string, number> = { "–": 556, "—": 1000, "“": 333, "”": 333, "‘": 222, "’": 222, "…": 1000, "·": 278, "•": 350 };

const LOWER_CASE_WIDTH = 556;
const BOLD_FACTOR = 1.08;

/** The width of one character in thousandths of the font size. */
export function widthOf(character: string, bold = false): number {
  const regular = ASCII_WIDTHS[character] ?? OTHER_WIDTHS[character] ?? LOWER_CASE_WIDTH;
  return bold ? regular * BOLD_FACTOR : regular;
}

/** The width of a piece of text in points at a font size. */
export function textWidth(text: string, fontSize: number, bold = false): number {
  let total = 0;
  for (const character of text) total += widthOf(character, bold);
  return (total * fontSize) / 1000;
}
