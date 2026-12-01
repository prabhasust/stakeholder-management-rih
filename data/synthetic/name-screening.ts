// Invented-person name screening for FR-009 to FR-013 and SYN-SAF-01 (data-model §2).
// Every invented name is checked against the office-holder list. Organisation is never used.
import { readFileSync } from "node:fs";
import type { OfficeHolderEntry } from "./office-holder-list";
import type { RejectionEntry } from "./types";

export interface NormalisedName {
  tokens: string[];
  given: string | null;
  middle: string[];
  family: string;
}

export interface ScreeningResources {
  honorifics: string[];
  shortForms: Record<string, string[]>;
}

export interface ListMatch {
  reason: "exact" | "partial";
  partialForm: 1 | 2 | 3 | 4 | null;
}

/** The most candidates one person may use before the build gives up (FR-012). */
export const CANDIDATE_LIMIT = 25;

/** Refusal that names the person's pack identifier and never a name. */
export class NameScreeningError extends Error {}

const FOLDED_LETTERS: Record<string, string> = { "ø": "o", "ł": "l", "đ": "d", "ß": "ss", "æ": "ae", "œ": "oe", "þ": "th" };

/** Reads the honorific list and the short forms of given names (tests/fixtures/name-screening). */
export function loadScreeningResources(folder = "tests/fixtures/name-screening"): ScreeningResources {
  const honorifics = JSON.parse(readFileSync(`${folder}/honorifics.json`, "utf8")) as { honorifics: string[] };
  const shortForms = JSON.parse(readFileSync(`${folder}/short-forms.json`, "utf8")) as { shortForms: Record<string, string[]> };
  return { honorifics: honorifics.honorifics, shortForms: shortForms.shortForms };
}

/** Normalises a name in the order of data-model §2 rule 1. */
export function normaliseName(name: string, honorifics: readonly string[]): NormalisedName {
  const folded = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[øłđßæœþ]/g, (letter) => FOLDED_LETTERS[letter])
    .replace(/['’]/g, "")
    .replace(/[^a-z ]/g, " ");
  const tokens = folded.split(" ").filter((token) => token !== "" && !honorifics.includes(token));
  const family = tokens[tokens.length - 1] ?? "";
  if (tokens.length < 2) return { tokens, given: null, middle: [], family };
  return { tokens, given: tokens[0], middle: tokens.slice(1, -1), family };
}

/** The normalised full name, used to find two people with the same name. */
export function normalFullName(name: string, resources: ScreeningResources): string {
  return normaliseName(name, resources.honorifics).tokens.join(" ");
}

/** Finds the first list entry the candidate matches, in the order exact, then partial forms 1, 2, 4, 3. */
export function matchAgainstList(candidate: string, entries: readonly OfficeHolderEntry[], resources: ScreeningResources): ListMatch | null {
  const normalCandidate = normaliseName(candidate, resources.honorifics);
  let bestMatch: ListMatch | null = null;
  for (const entry of entries) {
    const match = compareNames(normalCandidate, normaliseName(entry.name, resources.honorifics), resources.shortForms);
    if (match === null) continue;
    if (match.reason === "exact") return match;
    if (bestMatch === null) bestMatch = match;
  }
  return bestMatch;
}

function compareNames(candidate: NormalisedName, entry: NormalisedName, shortForms: Record<string, string[]>): ListMatch | null {
  if (candidate.tokens.join(" ") === entry.tokens.join(" ")) return { reason: "exact", partialForm: null };
  // A one-token name has no given name, so it can only match exactly.
  if (candidate.given === null || entry.given === null) return null;
  if (candidate.given === entry.family && candidate.family === entry.given) return partial(1);
  const sameFamily = candidate.family === entry.family;
  if (sameFamily && candidate.given === entry.given) return partial(2);
  if (sameFamily && isShortFormPair(candidate.given, entry.given, shortForms)) return partial(4);
  // Form 3 is last because it also covers form 2.
  if (sameFamily && candidate.given[0] === entry.given[0]) return partial(3);
  return null;
}

function partial(form: 1 | 2 | 3 | 4): ListMatch {
  return { reason: "partial", partialForm: form };
}

function isShortFormPair(first: string, second: string, shortForms: Record<string, string[]>): boolean {
  return (shortForms[first] ?? []).includes(second) || (shortForms[second] ?? []).includes(first);
}

export interface ChooseNameRequest {
  personId: string;
  nextCandidate: () => string;
  list: readonly OfficeHolderEntry[];
  resources: ScreeningResources;
  // Normalised full names of people already in the pack.
  acceptedFullNames: ReadonlySet<string>;
  // Other names screened together with a candidate, such as the short form of a given name (FR-013).
  extraNamesOf?: (candidate: string) => string[];
}

export interface ChosenName {
  name: string;
  rejections: RejectionEntry[];
}

/** Draws candidates until one passes screening; gives up after 25 (FR-012). */
export function chooseName(request: ChooseNameRequest): ChosenName {
  const rejections: RejectionEntry[] = [];
  for (let attempt = 1; attempt <= CANDIDATE_LIMIT; attempt += 1) {
    const candidate = request.nextCandidate();
    const rejection = screenCandidate(request, candidate, rejections.length > 0);
    // Each rejected name records the candidate that came after it, accepted or not.
    const previous = rejections[rejections.length - 1];
    if (previous) previous.replacementName = candidate;
    if (rejection === null) return { name: candidate, rejections };
    rejections.push(rejection);
  }
  throw new NameScreeningError(`person-could-not-be-named ${request.personId}`);
}

/** Screens a candidate and its extra names; returns the first rejection, or null when all pass. */
export function screenCandidate(request: ChooseNameRequest, candidate: string, isReplacement: boolean): RejectionEntry | null {
  for (const name of [candidate, ...(request.extraNamesOf?.(candidate) ?? [])]) {
    const rejection = screenOneName(request, name, isReplacement);
    if (rejection !== null) return rejection;
  }
  return null;
}

function screenOneName(request: ChooseNameRequest, candidate: string, isReplacement: boolean): RejectionEntry | null {
  const base ={ personId: request.personId, rejectedName: candidate, replacementName: "", pairRegeneration: false };
  const match = matchAgainstList(candidate, request.list, request.resources);
  // A replacement that matches the list is a collision, whatever form the match takes (FR-011).
  if (match !== null && isReplacement) {
    return { ...base, reason: "collision", partialForm: null, collisionKind: "replacement-matches-list" };
  }
  if (match !== null) return { ...base, reason: match.reason, partialForm: match.partialForm, collisionKind: null };
  if (request.acceptedFullNames.has(normalFullName(candidate, request.resources))) {
    return { ...base, reason: "collision", partialForm: null, collisionKind: "duplicate-full-name" };
  }
  return null;
}
