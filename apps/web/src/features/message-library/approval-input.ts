// F-022 (FR-015, FR-016, FR-017): what the approval screens check before they send anything, in plain words that name the field.
// The backend checks again; this only saves the user a trip when something is plainly missing.
import { APPROVAL_WORDS, LIBRARY_WORDS } from "./library-messages";
import type { PositionTypeCode } from "./library-types";

/** The longest wording and title the doors take (position-write-input.ts). */
export const MOST_WORDING = 20_000;
export const MOST_TITLE = 200;

export interface VersionValues { title: string; positionType: PositionTypeCode | ""; wording: string }
export type VersionField = keyof VersionValues;

/** What is wrong with a version's content, by field. Nothing is wrong with an empty result. */
export function versionFieldProblems(values: VersionValues): Partial<Record<VersionField, string>> {
  const found: Partial<Record<VersionField, string>> = {};
  if (values.title.trim() === "") found.title = APPROVAL_WORDS.titleRequired;
  else if (values.title.length > MOST_TITLE) found.title = `The title can be up to ${MOST_TITLE} characters. Shorten it.`;
  if (values.positionType === "") found.positionType = APPROVAL_WORDS.typeRequired;
  if (values.wording.trim() === "") found.wording = APPROVAL_WORDS.wordingRequired;
  else if (values.wording.length > MOST_WORDING) found.wording = `The wording can be up to ${MOST_WORDING.toLocaleString("en-AU")} characters. Shorten it.`;
  return found;
}

/** The fields of a version that differ from what the page showed, or undefined when none does (an unchanged save sends nothing). */
export function versionChangeOf(values: VersionValues, shown: VersionValues): { title?: string; positionType?: PositionTypeCode; wording?: string } | undefined {
  const change: { title?: string; positionType?: PositionTypeCode; wording?: string } = {};
  if (values.title.trim() !== shown.title) change.title = values.title.trim();
  if (values.positionType !== shown.positionType && values.positionType !== "") change.positionType = values.positionType;
  if (values.wording.trim() !== shown.wording) change.wording = values.wording.trim();
  return Object.keys(change).length === 0 ? undefined : change;
}

/** The decisions that take typed words. */
export type TextDecision = "return" | "return-to-draft";

/** The message for a decision's missing text, or undefined when the text will do. */
export function decisionTextProblem(decision: TextDecision, text: string): string | undefined {
  if (text.trim() !== "") return undefined;
  return decision === "return" ? LIBRARY_WORDS.addComment : APPROVAL_WORDS.addReason;
}
