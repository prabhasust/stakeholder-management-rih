// The register's own refusal words (F-014 FR-027; contract register-screens-ui.md UI-07). A refusal is told apart by
// its problem type, the field it names and the door that answered it, never by the problem's title. Anything the
// register has no words of its own for gets F-013's read or save message (problem-messages.ts), so the hub speaks
// alike everywhere. The words are the plan's **Proposal** wording, plain English at about a Year 8 reading level.
import { problemMessage, type ProblemKind, type ProblemMessage } from "../../shared/records/problem-messages";

/** The register write doors whose refusals have their own words. */
export type RegisterWriteDoor =
  | "createPerson" | "updatePerson" | "createOrganisation" | "updateOrganisation" | "archiveStakeholder" | "confirmStakeholder"
  | "changePrimaryOwner" | "addSecondaryOwner" | "endSecondaryOwner" | "addReferenceValue" | "changeReferenceValue";

/** A refusal as the screen sees it: the problem's kind and, for a 400, the field it names. */
export interface RegisterProblem {
  kind: ProblemKind;
  field?: string;
}

export const REGISTER_WORDS = {
  directoryOwned: "People from the directory are kept up to date automatically. You can't change them here.",
  primaryOwnerByScopeOnly: "Only an S&E lead or a data steward can change the primary owner.",
  ownerCannotOpen: "This person can't open this record, so they can't be an owner.",
  primaryOwnerRequired: "Choose the new primary owner first. A record always keeps one.",
  ownAncestor: "An organisation can't sit under itself or one of its own units.",
  duplicateWarning: "This looks like a record that is already in the hub.",
  duplicateCheckUnavailable: "The hub could not check for duplicates. You can still save.",
  archiveConfirm: "Archive this record? It will be hidden from lists. Its history, links and owners are kept.",
  confirmRecord: "Confirm this record? It will no longer show as unverified. The hub keeps who confirmed it and when.",
  rollUpIncomplete: "This shows records for the first 300 people. Open the people list to see everyone.",
  treeTruncated: "Not every unit is shown here. Open a unit to see the units under it.",
  noPrimaryOwner: "No primary owner",
} as const;

/** The words for a field in a sentence: "parentOrganisation" → "Parent organisation". */
const FIELD_WORDS: Record<string, string> = {
  organisation: "Organisation",
  parentOrganisation: "Parent organisation",
  group: "Stakeholder group",
  organisationType: "Organisation type",
  organisationStatus: "Organisation status",
  role: "Role",
};

function fieldWords(field: string): string {
  return FIELD_WORDS[field] ?? "This value";
}

/** "<Field> can't be found. Choose another." for an organisation or parent that is unknown or not open to the user. */
export function notFoundFieldWords(field: string): string {
  return `${fieldWords(field)} can't be found. Choose another.`;
}

/** "<Field> is no longer in use. Choose another." for a retired reference value. */
export function retiredFieldWords(field: string): string {
  return `${fieldWords(field)} is no longer in use. Choose another.`;
}

const DIRECTORY_DOORS: ReadonlySet<RegisterWriteDoor> = new Set(["updatePerson", "archiveStakeholder"]);
const NAMING_OWNER_DOORS: ReadonlySet<RegisterWriteDoor> = new Set(["changePrimaryOwner", "createPerson", "createOrganisation"]);
const ORGANISATION_FIELDS: ReadonlySet<string> = new Set(["organisation", "parentOrganisation"]);
const REFERENCE_FIELDS: ReadonlySet<string> = new Set(["group", "organisationType", "organisationStatus", "role"]);

/**
 * What the screen knows about the change it sent, which the refusal alone does not say. The backend gives the same
 * problem for cases the screen tells apart this way, so nothing about a hidden record is told (data-model §5).
 */
export interface SaveSituation {
  /** The record changed is an internal person: a 403 on its update or archive is `directory_owned`. */
  internalPerson?: boolean;
  /** The change names an owner other than the signed-in user: a 403 is `primary_owner_by_scope_only`. */
  namesAnotherOwner?: boolean;
  /** The change ends the current primary owner: a 400 on `owner` is `primary_owner_required`. */
  endsPrimaryOwner?: boolean;
  /** The move puts an organisation under one of its own units, as the screen's tree shows it. */
  underOwnUnit?: boolean;
}

/** The message for a refused register write, chosen by the problem, the door and what the screen sent. */
export function registerSaveMessage(problem: RegisterProblem, door: RegisterWriteDoor, situation: SaveSituation = {}): ProblemMessage {
  const { kind, field } = problem;
  if (kind === "not_allowed" && situation.internalPerson === true && DIRECTORY_DOORS.has(door)) return { lines: [REGISTER_WORDS.directoryOwned] };
  if (kind === "not_allowed" && NAMING_OWNER_DOORS.has(door) && (door === "changePrimaryOwner" || situation.namesAnotherOwner === true)) {
    return { lines: [REGISTER_WORDS.primaryOwnerByScopeOnly] };
  }
  if (kind === "bad_request" && field === "owner") {
    return { lines: [situation.endsPrimaryOwner === true ? REGISTER_WORDS.primaryOwnerRequired : REGISTER_WORDS.ownerCannotOpen] };
  }
  if (kind === "bad_request" && field === "parentOrganisation" && situation.underOwnUnit === true) return { lines: [REGISTER_WORDS.ownAncestor] };
  if (kind === "bad_request" && field !== undefined && ORGANISATION_FIELDS.has(field)) return { lines: [notFoundFieldWords(field)] };
  if (kind === "bad_request" && field !== undefined && REFERENCE_FIELDS.has(field)) return { lines: [retiredFieldWords(field)] };
  return problemMessage(kind, "save");
}
