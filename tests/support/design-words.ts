// The word rules of F-050 (FR-063, SC-015, NFR-UX-09), as plain functions so the words test and the planted-bad-string test
// use the same ones. Test-only.

/** Words and phrases the design never uses about a person or a relationship (FR-063, F-050 plan). */
const BANNED_PHRASES = [
  "stage bar", "probability", "chances of closing", "next-best", "campaign", "score", "grade", "rating",
];
/** Terms that must not appear in any string the user reads (FS 9.6, FR-017). */
const NEVER_SHOWN = ["scope", "persona"];
/** Third person where the design speaks to "you". */
const THIRD_PERSON = /\b(the user|the users|users|he|she|they|their|his|her)\b/i;
/** A date that is not "27 Nov 2026": numeric forms and ISO forms. */
const WRONG_DATE = /\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/;

const wordIn = (text: string, word: string) => new RegExp(`(^|[^a-z])${word.replace(/[-]/g, "[- ]")}s?($|[^a-z])`, "i").test(text);

/** The rules a string breaks, by name; an empty list means it is fine. */
export function brokenRules(text: string): string[] {
  const broken: string[] = [];
  for (const word of NEVER_SHOWN) if (wordIn(text, word)) broken.push(`says "${word}"`);
  for (const phrase of BANNED_PHRASES) if (wordIn(text, phrase)) broken.push(`says "${phrase}"`);
  if (THIRD_PERSON.test(text)) broken.push("is not second person");
  if (WRONG_DATE.test(text)) broken.push('shows a date other than "27 Nov 2026"');
  return broken;
}
