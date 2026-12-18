// RS-37 (F-035 CR-F035-01 part C, CR-F035-02 A; FR-008, FR-020): a row of a table that names party columns in the contract
// (`x-party-columns`: follow, mention, noted mark) belongs to the hub users those columns name. Every other user gets the
// answer for a missing row, before scope and level are judged. A copy of the access rule in CR-F035-02 part A: early
// warning only (NFR-INT-11); evidence for the rule comes from the real store and the access model.
// (RS-21 in `capture-owner-rule.ts` is the one-owner case of the same idea.)
import type { SeededHubUser } from "../shared/persona";
import { partyColumnsOfEntitySet } from "./columns";
import { hubUserOf } from "./draft-rule";
import { notFoundReply, type Reply } from "./reply";
import type { ColumnValues, StoredRow } from "./store";

export function isPartyOnlyTable(entitySet: string): boolean {
  return partyColumnsOfEntitySet(entitySet).length > 0;
}

/** Whether the row is another users's: the user is named by none of its party columns. A row naming nobody is nobody's (fail closed). */
export function isNotAPartyTo(user: SeededHubUser, row: StoredRow): boolean {
  const columns = partyColumnsOfEntitySet(row.entitySet);
  if (columns.length === 0) return false;
  return !columns.some((column) => String(row.columns[column] ?? "").toLowerCase() === hubUserOf(user));
}

/**
 * A create of a party-only row: its first party column (the one who wrote it) must be the caller. Naming another user
 * gets the missing-row answer, as RS-21 does, so the reply says nothing about whether that user exists.
 */
export function refuseCreateInAnotherName(callerHubUserId: string, entitySet: string, body: ColumnValues): Reply | undefined {
  // F-032 RS-45: a notification's party column is its recipient, who is not its writer; `raisedBy` is judged by its own rule.
  if (entitySet === "srih_notifications") return undefined;
  const [writerColumn] = partyColumnsOfEntitySet(entitySet);
  if (writerColumn === undefined) return undefined;
  return String(body[writerColumn] ?? "").toLowerCase() === callerHubUserId.toLowerCase() ? undefined : notFoundReply();
}
