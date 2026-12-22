// The name check of the assistant interface (data-model section 5, NCK-01 to NCK-07; ADR-F029-04).
// The hub does not send a question that names a person the asking user may open, and does not send an answer that names one:
// the other assistant gets the fixed "ask in the hub" reply instead. Which names count is decided by ONE read of the `person`
// table made as the asking user, so a person the user may not open is never read and never revealed by this check.
//
// What it does not catch (NCK-04): a given or family name alone, misspellings, nicknames, and people the user may not open.
// No alternative names are recorded in this build (NCK-03), so only `fullName` is matched.
import type { AccessControlledRecords } from "../access/access-controlled-records";

/** The one call the check makes: a list read through F-006's records gateway, already bound to the asking user. */
export type PersonListPort = Pick<AccessControlledRecords, "list">;

/** NCK-06 (DEC-F029-13): the largest read. Over either limit the read counts as failed, and nothing is matched. */
export const NAME_READ_LIMITS = { pageSize: 100, maxPages: 50, maxMilliseconds: 5000 } as const;

/** The full names this user may open, or the fact that they could not be read. Never a partial list. */
export type NameList = { kind: "names"; names: readonly string[] } | { kind: "unavailable" };

/** What one text check says. `unavailable` is never read as "no match". */
export type NameMatch = "match" | "no_match" | "unavailable";

const UNAVAILABLE: NameList = { kind: "unavailable" };
const REFUSAL_CATEGORIES: readonly string[] = ["not_allowed", "not_found"];

/**
 * NCK-02: a name is in the text when it is bounded by the start or end of the text, or by a character that is not a letter
 * or digit, ignoring case. White space in the name matches one or more white space characters. The name is matched as plain
 * text: a character that means something in a pattern is escaped first.
 */
export function textNamesPerson(text: string, fullName: string): boolean {
  return textNamesAny(text, [fullName]);
}

/** The same check for a whole list, which prepares the text once: the list can hold thousands of names. */
export function textNamesAny(text: string, fullNames: readonly string[]): boolean {
  const haystack = normalisedForMatching(text);
  return fullNames.some((fullName) => containsAsWholeWords(haystack, normalisedForMatching(fullName)));
}

/** Lower case, with every run of white space made one space, so "Ann   Lee" and "ann lee" read alike. */
const normalisedForMatching = (text: string): string => text.trim().toLowerCase().replace(/\s+/gu, " ");

const endsWithLetterOrDigit = (text: string): boolean => /[\p{L}\p{N}]$/u.test(text);
const startsWithLetterOrDigit = (text: string): boolean => /^[\p{L}\p{N}]/u.test(text);

/** Plain text search, no pattern: a name with a bracket or a dot in it means exactly those characters. */
function containsAsWholeWords(haystack: string, needle: string): boolean {
  if (needle === "") return false;
  for (let from = 0; ; ) {
    const at = haystack.indexOf(needle, from);
    if (at < 0) return false;
    const end = at + needle.length;
    // Two characters are looked at either side because a letter outside the basic range is two code units.
    if (!endsWithLetterOrDigit(haystack.slice(Math.max(0, at - 2), at)) && !startsWithLetterOrDigit(haystack.slice(end, end + 2))) return true;
    from = at + 1;
  }
}

/** NCK-01, NCK-06: pages the person list, `pageSize` 100, and gives up at 50 pages or 5,000 ms. */
async function readOpenableNames(people: PersonListPort): Promise<NameList> {
  const { pageSize, maxPages, maxMilliseconds } = NAME_READ_LIMITS;
  let stopTimer: ReturnType<typeof setTimeout> | undefined;
  // One clock for the whole read: a page that never answers, or many quick pages, end the read at the same moment.
  const timeUp = new Promise<"time_up">((resolve) => { stopTimer = setTimeout(() => resolve("time_up"), maxMilliseconds); });
  try {
    const names: string[] = [];
    let cursor: string | undefined;
    for (let page = 1; page <= maxPages; page += 1) {
      const result = await Promise.race([people.list("person", { fields: ["fullName"], pageSize, cursor }), timeUp]);
      if (result === "time_up") return UNAVAILABLE;
      // F-006's own rule refused the read (the user's role holds no right to view people): the user may open nobody, so there are no
      // names to match. F-006 words that refusal as `not_allowed`, or as `not_found` where it must not tell a refused read from an
      // empty one. It is a decision, not a fault; any other failure is a fault, and then nothing is matched (NCK-05).
      if (result.status === "failure") return REFUSAL_CATEGORIES.includes(result.error.category) ? { kind: "names", names: [] } : UNAVAILABLE;
      for (const record of result.value.records) if (typeof record.fullName === "string") names.push(record.fullName);
      cursor = result.value.nextCursor;
      if (cursor === undefined) return { kind: "names", names };
    }
    // A cursor is still there after the last page allowed: the list is longer than the limit, so it is not used.
    return UNAVAILABLE;
  } catch {
    return UNAVAILABLE;
  } finally {
    clearTimeout(stopTimer);
  }
}

export interface NameCheck {
  /** The openable names. The read is made the first time this or `textNamesPerson` is asked, and shared after that. */
  names(): Promise<NameList>;
  textNamesPerson(text: string): Promise<NameMatch>;
}

/**
 * One name check for one request (NCK-01, NCK-05). The question check and the reply check ask the same object, so the
 * person table is read once. Nothing is kept after the request: a new request makes a new check and a new read, and no
 * service identity is used because the port given is the user's own.
 */
export function createNameCheck(people: PersonListPort): NameCheck {
  let read: Promise<NameList> | undefined;
  const names = (): Promise<NameList> => (read ??= readOpenableNames(people));
  return {
    names,
    async textNamesPerson(text) {
      const list = await names();
      if (list.kind === "unavailable") return "unavailable";
      return textNamesAny(text, list.names) ? "match" : "no_match";
    },
  };
}
