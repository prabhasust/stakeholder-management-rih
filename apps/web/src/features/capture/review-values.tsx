// What the review's boxes hold, what is missing from them, and what "Confirm and save" sends (F-018 FR-015, FR-016,
// FR-022). Plain data and plain functions: no React here. Nothing here is ever saved to the capture item.
// A `.tsx` file although it draws nothing: the row type it uses is declared beside its screen.
import { canberraBoxValueOf, instantOfCanberraBoxValue } from "../../shared/format/date-time";
import { MAX_SUBJECT_LENGTH } from "../interactions/interaction-client";
import { TEXT_FIELDS, type TextFieldName } from "../interactions/interaction-form-values";
import { FORM_WORDS, neededWords } from "../interactions/interaction-messages";
import type { PersonRow } from "../interactions/PeopleGrid";
import { aiPartOf } from "./ai/ai-confirm-part";
import type { Decisions } from "./ai/decision-types";
import type { CaptureProposalView, CaptureReviewView, ConfirmRequest, ConfirmWithAi, ProposedAttachment } from "./capture-client";
import { REVIEW_WORDS } from "./capture-messages";

export interface ReviewValues {
  title: string;
  type: string;
  occurredAt: string;
  team: string;
  sensitivity: string;
  texts: Record<TextFieldName, string>;
  rows: PersonRow[];
  topics: string[];
  /** The user's own ticks, by attachment key. A file not named here keeps its default tick. */
  keep: Record<string, boolean>;
  /** F-020: what the user decided about each AI value, by the value's id. Empty when no proposal is shown. */
  decisions: Decisions;
}

/** The boxes that must be filled, in the order shown, so focus goes to the first one at fault. */
export const REQUIRED_FIELDS = ["title", "type", "occurredAt", "team", "sensitivity"] as const;
export type RequiredField = typeof REQUIRED_FIELDS[number];

const REQUIRED_LABELS: Record<RequiredField, string> = {
  title: "Title", type: "Type", occurredAt: "Date and time", team: REVIEW_WORDS.whoCanSee, sensitivity: "Sensitivity",
};

/**
 * What the review starts with: what was proposed. A team is chosen only when the user has just one, and a sensitivity
 * is never chosen for them (FR-015). A pasted note has no subject, so the user gives it one, and its text starts the
 * Notes box (FR-042).
 */
export function initialValuesOf(review: CaptureReviewView): ReviewValues {
  const matched = review.people.flatMap((person) => (person.personId === undefined ? [] : [{
    key: person.personId, personId: person.personId, displayName: person.displayName, personType: person.personType ?? "external",
    roleId: "", organisationName: person.organisationName ?? undefined,
  }]));
  return {
    title: review.sourceType === "note" ? "" : review.title,
    type: review.interactionType ?? "",
    occurredAt: canberraBoxValueOf(review.occurredAt),
    team: review.scopeChoices.length === 1 ? review.scopeChoices[0] : "",
    sensitivity: "",
    texts: { summary: "", notes: review.noteText ?? "", decisions: "", outcomes: "", stakeholderViews: "" },
    rows: matched,
    topics: [],
    keep: {},
    decisions: {},
  };
}

export function problemsOf(values: ReviewValues): Partial<Record<RequiredField, string>> {
  const problems: Partial<Record<RequiredField, string>> = {};
  for (const name of REQUIRED_FIELDS) {
    if (values[name].trim() === "") problems[name] = neededWords(REQUIRED_LABELS[name]);
  }
  if (values.title.trim().length > MAX_SUBJECT_LENGTH) problems.title = FORM_WORDS.subjectTooLong(MAX_SUBJECT_LENGTH);
  return problems;
}

/** Who is on a row with no role, each once. */
export function peopleNeedingRole(rows: readonly PersonRow[]): string[] {
  return [...new Set(rows.filter((row) => row.roleId === "").map((row) => row.displayName))];
}

export const isKept = (values: ReviewValues, file: ProposedAttachment): boolean => values.keep[file.attachmentKey] ?? file.tickedByDefault;

/**
 * The confirm request. Every file that can be stored is named once, kept or not. An empty text box, and a field hidden
 * from the user, is left out. A date and time the user did not touch is sent exactly as it came.
 */
export function confirmBodyOf(
  values: ReviewValues, review: CaptureReviewView, files: readonly ProposedAttachment[], hiddenFields: readonly string[],
  proposal?: CaptureProposalView,
): ConfirmWithAi {
  const ai = proposal === undefined ? undefined : aiPartOf(proposal, values.decisions);
  const filled = TEXT_FIELDS.filter((name) => !hiddenFields.includes(name) && values.texts[name].trim() !== "");
  const untouched = values.occurredAt === canberraBoxValueOf(review.occurredAt);
  const choices = files.filter((file) => file.storable).map((file) => ({ attachmentKey: file.attachmentKey, keep: isKept(values, file) }));
  return {
    type: values.type,
    occurredAt: untouched ? review.occurredAt : instantOfCanberraBoxValue(values.occurredAt),
    subject: values.title.trim(),
    people: values.rows.map((row) => ({ person: row.personId, role: row.roleId })),
    scope: values.team as ConfirmRequest["scope"],
    sensitivity: values.sensitivity as ConfirmRequest["sensitivity"],
    ...(filled.length > 0 ? { fields: Object.fromEntries(filled.map((name) => [name, values.texts[name]])) } : {}),
    ...(values.topics.length > 0 ? { topics: values.topics } : {}),
    ...(choices.length > 0 ? { attachments: choices } : {}),
    ...(ai === undefined ? {} : { ai }),
  };
}
