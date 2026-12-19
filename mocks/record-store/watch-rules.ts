// RS-48, RS-50 and RS-51 of the records mock for a signed-in user's writes to the watch tables (F-045 CR-F045-02;
// record-store-f045-delta.md section 2, rules RS-W2, RS-W4 and RS-W5). A copy of the rules, so early warning only (NFR-INT-11).
//
//   RS-48 (RS-W2)  A user never creates, changes, archives or deletes a watch item or a read position: only the policy watch read does.
//   RS-50 (RS-W4)  One decision per (watch item, target kind, target): a repeat is 412 `duplicate_decision`. A decision is never
//                  changed or deleted. The store sets who decided and when from the caller.
//   RS-51 (RS-W5)  One active watch link (srih_watchitemissues) per pair; only `state` to archived changes, and the store sets
//                  who removed it and when. A receipt is unique on (watch item, receipt id); only its status, the time checked and
//                  who stored the status change. A fixed column that is sent with another value is 400. Nothing here is deleted.
//                  The scope and level of a pair row or a receipt come from the ends it spans (record-rules.ts), so a row is
//                  returned only to a caller who may open both ends.
import { ruleRefusal } from "./record-rules";
import { forbiddenReply, preconditionFailedReply, type Reply } from "./reply";
import { ARCHIVED_STATE, type ColumnValues, type RecordStore, type StoredRow } from "./store";
import type { OperationContext } from "./operation-context";

const ITEMS = "srih_watchitems";
const POSITIONS = "srih_watchreadpositions";
const PAIRS = "srih_watchitemissues";
const DECISIONS = "srih_watchdecisions";
const RECEIPTS = "srih_watchreceipts";

export const WATCH_ENTITY_SETS: readonly string[] = [ITEMS, POSITIONS, PAIRS, DECISIONS, RECEIPTS];

/** The columns the store sets from the caller and the clock; a caller that sends one is refused (RS-50, RS-51). */
const STORE_SET_ON_CREATE: Record<string, readonly string[]> = {
  [PAIRS]: ["srih_linkedby@odata.bind", "srih_linkedon", "srih_removedby@odata.bind", "srih_removedon"],
  [DECISIONS]: ["srih_decidedby@odata.bind", "srih_decidedon"],
  [RECEIPTS]: ["srih_recordedby@odata.bind", "srih_recordedon"],
};
/** The columns of a receipt that may change after it is recorded. */
const RECEIPT_CHANGEABLE = ["srih_status", "srih_lastcheckedat", "srih_statusstoredby@odata.bind"];

export interface WatchOutcome {
  refusal?: Reply;
  body: ColumnValues;
}

const refused = (ruleId: string, text: string): WatchOutcome => ({ refusal: forbiddenReply(`SRIH:${ruleId} ${text}`), body: {} });

const userBind = (userId: string): string => `/systemusers(${userId})`;

/** The id a bind column or a lookup value names. */
function lookupId(columns: ColumnValues, name: string): string | undefined {
  const value = columns[`_${name}_value`] ?? columns[`${name}@odata.bind`];
  const text = typeof value === "string" ? value : undefined;
  return text?.replace(/^.*\(([0-9a-f-]{36})\)$/i, "$1").toLowerCase();
}

/** Whether an existing row holds this pair of ends (the active ones only for the watch link, as RS-51 says). */
function holdsPair(store: RecordStore, entitySet: string, same: (row: ColumnValues) => boolean, activeOnly: boolean): boolean {
  return store.rowsOf(entitySet).some((row) => (!activeOnly || row.columns.statecode !== ARCHIVED_STATE) && same(row.columns));
}

function createDecision(context: OperationContext, body: ColumnValues): WatchOutcome {
  const item = lookupId(body, "srih_watchitem");
  const target = String(body.srih_target ?? "").toLowerCase();
  const duplicate = holdsPair(context.store, DECISIONS, (row) => lookupId(row, "srih_watchitem") === item
    && row.srih_targetkind === body.srih_targetkind && String(row.srih_target ?? "").toLowerCase() === target, false);
  if (duplicate) return { refusal: preconditionFailedReply("SRIH:RS-50 duplicate_decision: this suggestion already has a decision."), body };
  return { body: { ...body, "srih_decidedby@odata.bind": userBind(context.userId), srih_decidedon: new Date().toISOString() } };
}

function createPair(context: OperationContext, body: ColumnValues): WatchOutcome {
  const item = lookupId(body, "srih_watchitem");
  const issue = lookupId(body, "srih_issue");
  const duplicate = holdsPair(context.store, PAIRS, (row) => lookupId(row, "srih_watchitem") === item && lookupId(row, "srih_issue") === issue, true);
  if (duplicate) return { refusal: preconditionFailedReply("SRIH:RS-51 duplicate_link: this watch item is already linked to this issue."), body };
  return { body: { ...body, "srih_linkedby@odata.bind": userBind(context.userId), srih_linkedon: new Date().toISOString() } };
}

function createReceipt(context: OperationContext, body: ColumnValues): WatchOutcome {
  const item = lookupId(body, "srih_watchitem");
  const duplicate = holdsPair(context.store, RECEIPTS, (row) => lookupId(row, "srih_watchitem") === item && row.srih_receiptid === body.srih_receiptid, false);
  if (duplicate) return { refusal: preconditionFailedReply("SRIH:RS-51 duplicate_receipt: this receipt is already kept for this watch item."), body };
  return { body: { ...body, "srih_recordedby@odata.bind": userBind(context.userId), srih_recordedon: new Date().toISOString() } };
}

function changePair(context: OperationContext, body: ColumnValues): WatchOutcome {
  const others = Object.keys(body).filter((column) => column !== "statecode");
  if (others.length > 0 || body.statecode !== ARCHIVED_STATE) {
    return { refusal: ruleRefusal("RS-51", others[0] ?? "statecode", "Only state to archived changes on a watch link."), body };
  }
  return { body: { ...body, "srih_removedby@odata.bind": userBind(context.userId), srih_removedon: new Date().toISOString() } };
}

function changeReceipt(body: ColumnValues): WatchOutcome {
  const fixed = Object.keys(body).find((column) => !RECEIPT_CHANGEABLE.includes(column));
  return fixed ? { refusal: ruleRefusal("RS-51", fixed.replace("@odata.bind", ""), "Only the status, the time checked and who stored it change on a receipt."), body } : { body };
}

/**
 * Judges a signed-in user's create or change of a row of the five watch tables, and returns the body with the columns the store
 * sets. A row of any other table is returned as it came. The standard rules (shape, scope, version) still run afterwards.
 */
export function judgeWatchWrite(context: OperationContext, entitySet: string, row: StoredRow | undefined, body: ColumnValues, isCreate: boolean): WatchOutcome {
  if (!WATCH_ENTITY_SETS.includes(entitySet)) return { body };
  if (entitySet === ITEMS || entitySet === POSITIONS) return refused("RS-48", "Only the policy watch read writes watch items and its read position.");
  const storeSet = Object.keys(body).find((column) => (STORE_SET_ON_CREATE[entitySet] ?? []).includes(column));
  if (storeSet) return { refusal: forbiddenReply(`SRIH:RS-51:${storeSet.replace("@odata.bind", "")} The store sets this column from the caller.`), body };
  if (isCreate) {
    if (entitySet === DECISIONS) return createDecision(context, body);
    if (entitySet === PAIRS) return createPair(context, body);
    return createReceipt(context, body);
  }
  if (entitySet === DECISIONS) return refused("RS-50", "A decision is never changed.");
  if (row === undefined) return { body };
  return entitySet === PAIRS ? changePair(context, body) : changeReceipt(body);
}

/** RS-48, RS-50, RS-51: nothing is deleted from the five watch tables, whoever asks. */
export function refuseWatchDelete(entitySet: string): Reply | undefined {
  return WATCH_ENTITY_SETS.includes(entitySet) ? forbiddenReply("SRIH:RS-48 Nothing is deleted from the watch tables.") : undefined;
}
