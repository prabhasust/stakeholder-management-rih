// The initials an avatar shows (F-050 FR-011): the first letter of the first word and of the last word of a name, upper
// case. One word gives one letter. A hyphenated or apostrophe name part counts as one word, so "Teodora Ash-Venn" is TA and
// "Dara O'Linden" is DO. Only letters and digits count; an empty name gives nothing.

/** The one or two initials of a name. */
export function initialsOf(name: string): string {
  const words = name.split(/\s+/).filter((word) => /^[\p{L}\p{N}]/u.test(word));
  if (words.length === 0) return "";
  const first = words[0];
  const last = words[words.length - 1];
  return (words.length === 1 ? first[0] : first[0] + last[0]).toLocaleUpperCase("en-AU");
}
