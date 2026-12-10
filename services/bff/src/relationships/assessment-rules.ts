// F-025 T019 (FR-001, FR-002, FR-003, FR-006; data-model.md sections 1.1 and 5): the rules for a new assessment, checked
// before any store call. Pure: it reads a body and a user's access, never the store. A refusal carries the reason of
// data-model section 5 and the field at fault; the door turns that into a problem (relationship-problems.ts) and logs the
// reason, and the reply never says more than the problem's kind and field.
import type { UserAccess } from "../../../../packages/access-model";
import { uuidVersion5 } from "../assistant/document-log-id";
import { hiddenFieldsOf } from "../access/record-facts";
import type { RelationshipRefusal } from "../api/relationship-problems";
import { ASSESSED_STATUSES, type AssessedStatus } from "./relationship-settings";

export const SENTIMENTS = ["positive", "neutral", "negative"] as const;
export type Sentiment = (typeof SENTIMENTS)[number];

/** The four scores of an assessment, each a whole number 1 to 5. */
export const SCORE_FIELDS = ["power", "proximity", "interest", "urgency"] as const;
export type ScoreField = (typeof SCORE_FIELDS)[number];

export const MAX_COMMENT_LENGTH = 4000;

/** What a relationship owner types (contracts AssessmentInput). Sentiment and comment are null when left empty. */
export interface AssessmentInput {
  relationshipStatus: AssessedStatus;
  sentiment: Sentiment | null;
  power: number;
  proximity: number;
  interest: number;
  urgency: number;
  comment: string | null;
}

export type CheckedAssessment = { ok: true; value: AssessmentInput } | { ok: false; reason: RelationshipRefusal; field: string };

/** The fields the hub sets itself. Naming one is `not_settable`, so a caller can never choose who assessed or when. */
const HUB_SET_FIELDS = ["assessedBy", "assessedOn", "priorityScore", "scope", "sensitivity", "stakeholder"];
const TYPED_FIELDS: readonly string[] = ["relationshipStatus", "sentiment", ...SCORE_FIELDS, "comment"];

const refused = (reason: RelationshipRefusal, field: string): CheckedAssessment => ({ ok: false, reason, field });
const isMissing = (value: unknown): boolean => value === undefined || value === null;

/**
 * Checks the body of a new assessment. The first problem found is the one reported, in a fixed order: a field the hub
 * sets, then the required status and scores, then each value on its scale, then the comment's length.
 */
export function checkedAssessmentInput(body: unknown): CheckedAssessment {
  if (body === null || typeof body !== "object" || Array.isArray(body)) return refused("required", "relationshipStatus");
  const input = body as Record<string, unknown>;
  // The first name not in the typed list is refused, whether it is one the hub sets or an unknown one.
  const stranger = Object.keys(input).find((name) => !TYPED_FIELDS.includes(name) || HUB_SET_FIELDS.includes(name));
  if (stranger !== undefined) return refused("not_settable", stranger.slice(0, 60));

  for (const field of ["relationshipStatus", ...SCORE_FIELDS]) if (isMissing(input[field])) return refused("required", field);
  if (!(ASSESSED_STATUSES as readonly unknown[]).includes(input.relationshipStatus)) return refused("not_on_scale", "relationshipStatus");
  for (const field of SCORE_FIELDS) {
    const score = input[field];
    if (typeof score !== "number" || !Number.isInteger(score) || score < 1 || score > 5) return refused("out_of_range", field);
  }
  if (!isMissing(input.sentiment) && !(SENTIMENTS as readonly unknown[]).includes(input.sentiment)) return refused("not_on_scale", "sentiment");
  // ASSUMPTION (T019): a comment that is not text cannot be kept as typed, so it is refused as a value off its field's scale.
  if (!isMissing(input.comment) && typeof input.comment !== "string") return refused("not_on_scale", "comment");
  if (typeof input.comment === "string" && input.comment.length > MAX_COMMENT_LENGTH) return refused("too_long", "comment");

  return {
    ok: true,
    value: {
      relationshipStatus: input.relationshipStatus as AssessedStatus,
      sentiment: isMissing(input.sentiment) ? null : (input.sentiment as Sentiment),
      power: input.power as number, proximity: input.proximity as number, interest: input.interest as number, urgency: input.urgency as number,
      comment: isMissing(input.comment) ? null : (input.comment as string),
    },
  };
}

/**
 * The column-profile check (F-006 FR-010; Story 1 sc. 7): an assessment may be recorded only by a caller who is not
 * kept from any of its opinion fields. The caller sees the same refusal as for a non-owner, so it does not say which.
 */
export function holdsAssessmentProfile(user: UserAccess): boolean {
  return hiddenFieldsOf(user, "assessment").length === 0;
}

/**
 * The namespace of F-025's assessment ids. Fixed for good: changing it would give a repeat of an earlier request a new
 * id, and the repeat would save a second assessment. It is a random uuid with no meaning of its own.
 */
export const SRIH_ASSESSMENT_NAMESPACE = "b7e1d4c2-5a9f-4d3e-8c61-2f0a9e7b4d15";

/**
 * The record id of a new assessment: a UUID v5 of the stakeholder, the caller and the Idempotency-Key (research R-06). A
 * repeat of one request is the same record, even after the backend forgot its kept replies; a different key, caller or
 * stakeholder is a different one. The key's case is ignored, as the kept-reply rule ignores it.
 */
export function assessmentIdOf(stakeholderId: string, callerId: string, idempotencyKey: string): string {
  const name = [stakeholderId, callerId, idempotencyKey].map((part) => part.toLowerCase()).join(":");
  return uuidVersion5(SRIH_ASSESSMENT_NAMESPACE, name);
}
