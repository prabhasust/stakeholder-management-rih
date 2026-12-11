// What each reference list has and what the browser checks before it sends (F-034 FR-004; contracts/admin-area-ui.md section 2;
// data-model.md sections 1 and 7). The backend decides again on every call; these checks only save the user a round trip and
// give them the words beside the field. Plain TypeScript, no screen code, so it is easy to read on its own.
import type { AdminReferenceList, ReferenceValue } from "../api/admin-client";
import { REFERENCE_WORDS } from "../admin-messages";

/** The fields a list has. A list not named here has a name only. */
export interface ListShape {
  description?: boolean;
  side?: boolean;
  parent?: boolean;
  liveFromRelease?: boolean;
  internalOnly?: boolean;
  /** The list has a set order the administrator can change (role, status scale, sentiment). */
  ordered?: boolean;
  /** `false` on the status scale: it has exactly four values. */
  canAdd: boolean;
}

export const LIST_SHAPES: Record<AdminReferenceList, ListShape> = {
  role: { description: true, side: true, ordered: true, canAdd: true },
  "stakeholder-group": { description: true, parent: true, liveFromRelease: true, canAdd: true },
  topic: { parent: true, canAdd: true },
  category: { parent: true, canAdd: true },
  "organisation-type": { canAdd: true },
  "organisation-status": { canAdd: true },
  "interaction-type": { internalOnly: true, canAdd: true },
  "status-rating": { ordered: true, canAdd: false },
  sentiment: { ordered: true, canAdd: true },
};

export const MAX_NAME = 200;
export const MAX_DESCRIPTION = 1500;
/** The reorder door refuses a list longer than this, so the screen offers no move on it. */
export const MAX_ORDERED_VALUES = 200;

/** The two parent rows of F-014 (DEC-F014-05); a category may not take their names. */
const RESERVED_CATEGORY_NAMES = ["organisation type", "organisation status"];

/**
 * The words beside the name field, or undefined when the name is fine to send.
 * `others` is every value of the list except the one being renamed, retired ones included.
 */
export function nameProblem(name: string, list: AdminReferenceList, others: readonly ReferenceValue[]): string | undefined {
  const trimmed = name.trim();
  if (trimmed.length < 1 || trimmed.length > MAX_NAME) return REFERENCE_WORDS.nameLength;
  const lower = trimmed.toLowerCase();
  if (list === "category" && RESERVED_CATEGORY_NAMES.includes(lower)) return REFERENCE_WORDS.nameReserved;
  const same = others.find((other) => other.name.trim().toLowerCase() === lower);
  if (same === undefined) return undefined;
  return same.active ? REFERENCE_WORDS.nameTaken : REFERENCE_WORDS.nameTakenRetired;
}

export const descriptionProblem = (description: string): string | undefined =>
  (description.length > MAX_DESCRIPTION ? REFERENCE_WORDS.descriptionLength : undefined);
