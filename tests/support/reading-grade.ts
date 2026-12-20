// F-022 T065: the Flesch-Kincaid grade of a screen word, for the NFR-002 check "about a Year 8 reading level". A small, repeatable count, not a judgement:
// grade = 0.39 * (words per sentence) + 11.8 * (syllables per word) - 15.59. Syllables are counted by vowel groups, with a silent final "e" not counted.
// Test-only.

export function syllablesOf(word: string): number {
  const letters = word.toLowerCase().replace(/[^a-z]/g, "");
  if (letters.length === 0) return 0;
  if (letters.length <= 3) return 1;
  const stem = letters.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  return Math.max(1, stem.match(/[aeiouy]{1,2}/g)?.length ?? 1);
}

/** The grade of one text. A text with no words has no grade (0). Very short texts are scored as one sentence. */
export function readingGradeOf(text: string): number {
  const sentences = Math.max(1, text.split(/[.!?]+(?:\s|$)/).filter((part) => part.trim() !== "").length);
  const words = text.split(/\s+/).filter((word) => /[A-Za-z]/.test(word));
  if (words.length === 0) return 0;
  const syllables = words.reduce((sum, word) => sum + syllablesOf(word), 0);
  return 0.39 * (words.length / sentences) + 11.8 * (syllables / words.length) - 15.59;
}
