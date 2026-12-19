// F-031 T041 (FR-001, FR-029; contract `RecordDataQuality`): what a record shows about its data quality: its steward and the steward's
// state, its review date, whether it is unverified or archived, and the actions this user may take on it. Anyone who may open the
// record sees it; for anyone else the record does not exist (one 404, as F-013 RDC-04). Nothing is stored: every flag is worked out
// from the record as this user reads it. The stale reasons are worked out from the contact the user may open (stale-readings.ts).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, type RecordFacts, type UserAccess } from "../../../../packages/access-model";
import { reviewState, type StaleReason } from "../../../../packages/data-quality-rules";
import type { TableName } from "../../../../packages/canonical-model/types";
import { factsOf } from "../access/record-facts";
import { mayChangePrimaryOwner } from "../register/owners";
import type { GroupsOf } from "../activity/colleagues";
import type { HubUserRef } from "../register/register-views";
import { holdsRecertifyGrant, mayEditAny, stewardStateOf, type StewardState } from "./steward-eligibility";

/** The four record types that have a steward, as the contract names them, and the store table of each. */
export const STEWARDED_TABLES = { person: "person", organisation: "organisation", issue: "issue", position: "position" } as const satisfies Record<string, TableName>;
export type StewardedType = keyof typeof STEWARDED_TABLES;

export const isStewardedType = (value: string | undefined): value is StewardedType => value !== undefined && Object.hasOwn(STEWARDED_TABLES, value);

/** The types a record can be recertified on (an issue has no review date: Q6). */
export const RECERTIFIABLE_TYPES: readonly StewardedType[] = ["person", "organisation", "position"];

/**
 * The fields each table is read with here; the store refuses a field a table does not have. Besides what a list shows, every field a
 * completeness list may name is read (the settings catalogue's `allowed`), so a list the administrator changes needs no code change.
 */
export const QUALITY_FIELDS: Record<StewardedType, string[]> = {
  person: [
    "state", "steward", "nextReviewDate", "verified", "personType", "personStatus", "fullName", "givenName", "familyName",
    "organisation", "positionTitle", "branch", "workEmail", "workPhone", "responsiblePerson", "hubUser",
  ],
  organisation: [
    "state", "steward", "nextReviewDate", "verified", "name", "organisationType", "status", "group", "parentOrganisation", "responsiblePerson",
  ],
  issue: ["state", "steward", "title", "category", "status", "responsiblePerson"],
  position: ["state", "steward", "nextReviewDate", "title", "positionType", "issue", "status", "approver", "responsiblePerson"],
};

export interface DataQualityActions {
  mayRecertify: boolean;
  mayAssignSteward: boolean;
  mayConfirm: boolean;
  mayChangeOwner: boolean;
}

export interface RecordDataQualityBody {
  recordType: StewardedType;
  id: string;
  version: string;
  steward: HubUserRef | null;
  stewardState: StewardState | "not-stewarded";
  nextReviewDate: string | null;
  reviewState: "overdue" | "due-today" | "not-due" | "none";
  staleReasons: StaleReason[];
  unverified: boolean;
  archived: boolean;
  actions: DataQualityActions;
  settingsState: "readable" | "unavailable";
}

const text = (value: unknown): string | undefined => (typeof value === "string" && value !== "" ? value : undefined);
export const isArchivedRow = (row: StoredRecord): boolean => row.state === "archived" || row.removal === "archived";
export const isInternalPerson = (type: StewardedType, row: StoredRecord): boolean => type === "person" && row.personType === "internal";

/** A record is a stewarded record when it is not archived and, for a person, not internal (data-model section 3). */
export const isStewardedRecord = (type: StewardedType, row: StoredRecord): boolean => !isArchivedRow(row) && !isInternalPerson(type, row);

/** The actions the user may take on the record now (data-model section 5). Every action door decides again. */
export function actionsOf(user: UserAccess, type: StewardedType, row: StoredRecord, facts: RecordFacts): DataQualityActions {
  const mayEdit = decideAction(user, "edit", facts).allowed;
  const stewarded = isStewardedRecord(type, row);
  const mayApprove = decideAction(user, "approve", facts).allowed;
  return {
    mayRecertify: stewarded && RECERTIFIABLE_TYPES.includes(type) && holdsRecertifyGrant(user) && mayEdit,
    mayAssignSteward: stewarded && mayEditAny(user) && mayEdit,
    mayConfirm: (type === "person" || type === "organisation") && mayEdit && mayApprove,
    mayChangeOwner: (type === "person" || type === "organisation") && mayEdit && mayChangePrimaryOwner(user),
  };
}

/**
 * The reply for one record read as the user. `names` holds the steward's name (a steward who left is still named). `stale` is what
 * stale-readings.ts worked out for this user (the reasons, and whether `stale.days` could be read). An internal person shows no steward
 * and no review date (FR-029).
 */
export function recordDataQualityOf(input: {
  type: StewardedType; row: StoredRecord; user: UserAccess; groupsOf: GroupsOf; settings: Parameters<typeof stewardStateOf>[0]["settings"];
  names: ReadonlyMap<string, HubUserRef>; today: string; stale: { reasons: StaleReason[]; settingsState: "readable" | "unavailable" };
}): RecordDataQualityBody {
  const { type, row, user, groupsOf, settings, names, today, stale } = input;
  const table = STEWARDED_TABLES[type];
  const facts = factsOf(table, row);
  const archived = isArchivedRow(row);
  const internal = isInternalPerson(type, row);
  const stewardId = internal ? undefined : text(row.steward);
  const state = internal ? "not-stewarded" : archived ? "not-stewarded" : stewardStateOf({ steward: stewardId, groupsOf, settings, facts });
  return {
    recordType: type,
    id: row.id,
    version: row.version,
    steward: stewardId === undefined ? null : names.get(stewardId) ?? { id: stewardId, displayName: "Hub user" },
    stewardState: state,
    nextReviewDate: internal ? null : text(row.nextReviewDate)?.slice(0, 10) ?? null,
    // An issue, an internal person, an archived record and a record with no date have no review state (data-model section 3).
    reviewState: internal || archived || type === "issue" ? "none" : reviewState(text(row.nextReviewDate)?.slice(0, 10) ?? null, today),
    staleReasons: stale.reasons,
    unverified: (type === "person" || type === "organisation") && !internal && row.verified === false,
    archived,
    actions: actionsOf(user, type, row, facts),
    settingsState: stale.settingsState,
  };
}
