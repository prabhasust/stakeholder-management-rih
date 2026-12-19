// RS-14 of the records mock: what a change to one of F-008's four tables may do (CR-F008-03, data-model.md
// section 2 of F-008). The hub service may create and read all four. It may change nothing on the two audit
// tables, only the four delivery columns of the outbox and only `srih_cursor` and `srih_updatedat` of the cursor
// table, and it may delete nothing. A copy of the security role, so early warning only (NFR-INT-11): the evidence
// that the real role refuses these changes comes from the real store.
import { scopeRuleOf } from "./columns";
import { forbiddenReply, type Reply } from "./reply";
import type { ColumnValues } from "./store";

/** The columns a change may name, for each table that is limited. A table not listed here is not limited by RS-14. */
const UPDATABLE_COLUMNS: Record<string, readonly string[]> = {
  srih_elevationrequests: [],
  srih_elevationsteps: [],
  srih_securityeventoutboxes: ["srih_status", "srih_attempts", "srih_nextattemptat", "srih_lasterrorcategory"],
  srih_readcursors: ["srih_cursor", "srih_updatedat"],
};

/** RS-14 for a change (an archive is a change of `statecode`, so it is refused on all four tables). */
export function refuseUpdateByPrivilege(entitySet: string, body: ColumnValues): Reply | undefined {
  const allowed = UPDATABLE_COLUMNS[entitySet];
  if (allowed === undefined) return undefined;
  const refused = Object.keys(body).find((column) => !allowed.includes(column));
  return refused === undefined ? undefined : forbiddenReply("The role has no privilege to change this table or column.");
}

/**
 * The tables that are created and read only: F-023's risk escalation history and escalation events (RS-21), F-021's
 * commitment history (RS-22), F-025's stakeholder assessments (RS-24) and F-034's success measure results (RS-34), which
 * are kept for ever, and F-024's document history (RS-27). Unlike F-008's tables, users write them, so no user at all
 * may change, archive or delete a row.
 */
const APPEND_ONLY_TABLES: readonly string[] = [
  "srih_riskescalations", "srih_escalationevents", "srih_commitmenthistories", "srih_assessments", "srih_documenthistories",
  // F-035 RS-36: the activity entries and the mentions are kept as written.
  "srih_activities", "srih_mentions",
  "srih_measureresults",
];

/** F-024's link table: a link ends by archive (RS-12) and is never deleted (RS-27). F-022: an issue is closed, never deleted (FR-009, BRU-10). */
const NEVER_DELETED_TABLES: readonly string[] = [
  "srih_documentlinks", "srih_issues",
  // F-032 RS-47: nothing is deleted from a notification, by a user, an administrator or the job (retention is OI-F032-RETENTION).
  "srih_notifications",
];

/** RS-21, RS-22, RS-24, RS-27, RS-34 and RS-36 for a change or an archive. */
export function refuseUpdateOfAppendOnly(entitySet: string): Reply | undefined {
  return APPEND_ONLY_TABLES.includes(entitySet) ? forbiddenReply("The role has no privilege to change rows of this table.") : undefined;
}

/**
 * RS-14, RS-21, RS-22, RS-24, RS-27, RS-34 and RS-36 for a delete: nothing is deleted from any of these tables. RS-32 (F-034):
 * nor from a reference table, whoever asks. A reference value is retired, never removed, so a record that holds it still reads.
 */
export function refuseDeleteByPrivilege(entitySet: string): Reply | undefined {
  const isProtected = UPDATABLE_COLUMNS[entitySet] !== undefined || APPEND_ONLY_TABLES.includes(entitySet) || NEVER_DELETED_TABLES.includes(entitySet);
  if (isProtected) return forbiddenReply("The role has no privilege to delete from this table.");
  return scopeRuleOf(entitySet) === "reference"
    ? forbiddenReply("SRIH:RS-32:srih_active A reference value is retired, never deleted.") : undefined;
}
