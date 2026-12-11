// RS-21 (F-018 CR-F018-01 part E, FR-041): a row of a table that names an owner column in the contract
// (`x-owner-column`: the five capture tables and F-027's saved views) belongs to that one hub user. Every other user gets the answer for a
// missing row. A copy of the access rule in CR-F018-02 part A: early warning only (NFR-INT-11); evidence for the rule
// comes from the real store and the access model.
// (F-023 also writes "RS-21" for its append-only tables in table-privileges.ts; that is a separate rule.)
import type { SeededHubUser } from "../shared/persona";
import { ownerColumnOf } from "./columns";
import { hubUserOf } from "./draft-rule";
import { badRequestReply, forbiddenReply, notFoundReply, type Reply } from "./reply";
import { ARCHIVED_STATE, type ColumnValues, type StoredRow } from "./store";

const CAPTURE_ITEMS = "srih_captureitems";
const AI_SUGGESTIONS = "srih_aisuggestions";
const OPT_INS = "srih_calendaroptins";
/** The column a write names the owner with, from the column a read returns it in (`_x_value` is written as `x@odata.bind`). */
const ownerBindOf = (ownerColumn: string): string => ownerColumn.replace(/^_(.*)_value$/, "$1@odata.bind");

const bindOf = (hubUserId: string): string => `/systemusers(${hubUserId.toLowerCase()})`;
// The same message shape as the other rules, written here so this file and record-rules.ts do not import each other.
const refusedByRule = (column: string, why: string): Reply => badRequestReply(`SRIH:RS-21:${column} ${why}`);

export function isOwnerOnlyTable(entitySet: string): boolean {
  return ownerColumnOf(entitySet) !== undefined;
}

/** Whether the row is another user's. A row of an owner-only table that names nobody is nobody's (fail closed). */
export function isAnotherUsersRow(user: SeededHubUser, row: StoredRow): boolean {
  if (row.entitySet === AI_SUGGESTIONS) return isAnotherUsersLogRow(user, row);
  const column = ownerColumnOf(row.entitySet);
  if (column === undefined) return false;
  return String(row.columns[column] ?? "").toLowerCase() !== hubUserOf(user);
}

/**
 * RS-24d (F-020): an AI Suggestion log row is a child of its target. While the target is a capture item, the row is the
 * item's owner's alone, as the item is; once it points at the record the item became, that record's own rule applies.
 */
function isAnotherUsersLogRow(user: SeededHubUser, row: StoredRow): boolean {
  if (!String(row.columns.srih_targetrecord ?? "").startsWith("capture-item:")) return false;
  return String(row.columns._srih_user_value ?? "").toLowerCase() !== hubUserOf(user);
}

/**
 * A create of an owner-only row: it may name the caller only, and gets the caller when it names nobody (as Dataverse
 * makes the creator the owner). Naming another user gets the missing-row answer.
 */
export function prepareOwnedCreate(callerId: string, entitySet: string, body: ColumnValues): { refusal?: Reply; body: ColumnValues } {
  const column = ownerColumnOf(entitySet);
  if (column === undefined) return { body };
  const bind = ownerBindOf(column);
  const named = body[bind];
  if (named === undefined) return { body: { ...body, [bind]: bindOf(callerId) } };
  return String(named).toLowerCase() === bindOf(callerId) ? { body } : { refusal: notFoundReply(), body };
}

/**
 * F-020 (ADR-F020-04, step 2c): the one change a confirmed item still takes. When the second phase of a confirm is done, the
 * owner empties the item's `aiProposal` (it held `confirming`). Nothing else on a confirmed or dismissed item changes.
 * ASSUMPTION (T052): the plan's step 2c needs this; the real store's matching rule is to be settled by a change request.
 */
function finishesSecondPhase(row: StoredRow, body: ColumnValues): boolean {
  const names = Object.keys(body);
  return row.columns.srih_status === "confirmed" && names.length === 1 && names[0] === "srih_aiproposal" && body.srih_aiproposal === null;
}

/** The changes even the owner may not make (data-model §2 and §3). Asked after the row was found as the owner's own. */
export function refuseOwnedChange(row: StoredRow, body: ColumnValues): Reply | undefined {
  const column = ownerColumnOf(row.entitySet);
  if (column === undefined) return undefined;
  const bind = ownerBindOf(column);
  if (bind in body && String(body[bind]).toLowerCase() !== bindOf(String(row.columns[column]))) {
    return refusedByRule(bind.replace("@odata.bind", ""), "A row is not given to another user.");
  }
  if (row.entitySet === CAPTURE_ITEMS && row.columns.srih_status !== "new" && !finishesSecondPhase(row, body)) {
    return refusedByRule("srih_status", "A confirmed or dismissed capture item is not changed.");
  }
  const edited = Object.keys(body).find((name) => !(name === "statecode" && body[name] === ARCHIVED_STATE));
  if (row.entitySet === OPT_INS && edited !== undefined) {
    return refusedByRule(edited, "An opt-in row is only ever archived.");
  }
  return undefined;
}

/** No capture role holds Delete (data-model §8), so not even the owner deletes a row. */
export function refuseOwnedDelete(entitySet: string): Reply | undefined {
  return isOwnerOnlyTable(entitySet) ? forbiddenReply("SRIH:RS-21:statecode Rows of this table are not deleted.") : undefined;
}
