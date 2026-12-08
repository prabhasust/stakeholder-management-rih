// Calendar matching's on or off decision (FR-006, FR-007, NFR-PRV-03; data-model §3 and §4). One row is one decision
// and is never edited: a new decision, the user's or the hub's, is a new row, and the same change set archives the
// older ones. Every caller asks `currentDecision`, so an old "on" cannot be used by a path that forgot a rule.
import { randomUUID } from "node:crypto";
import type { ChangeSetWrite, StoredRecord } from "../../../../connectors/record-store/port";
import { createSuccessResult, type ConnectorResult } from "../../../../connectors/shared/result";
import type { UserAccess } from "../../../../packages/access-model";
import { withChangeLogged } from "../access/access-logging-steps";
import { storeTableOf } from "../access/record-facts";
import type { RegisterReader } from "../register/register-reads";
import { captureAccessOf, mayUseCapture } from "./capture-access";
import { ownOptInDecision, ownReadPoint } from "./capture-records";

export interface MatchingContext {
  /** One request's reader, as the signed-in user. */
  reader: RegisterReader;
  switchedOn: boolean;
  /** The hub clock's time of this request. */
  now: Date;
}

export type MatchingDecision =
  /** `optInId` is the row a read point must belong to. */
  | { state: "on"; optInId: string; since: string }
  | { state: "off" };

type WrittenBy = "user" | "access_changed" | "no_readable_record";

const OFF: MatchingDecision = { state: "off" };
const success = <Value>(value: Value) => createSuccessResult({ operation: "calendarDecision", value });

/** The access a decision is made under, as one text: each team scope with its clearance, in name order. */
export function decidedUnderAccessOf(user: UserAccess): string {
  return [...user.scopes].sort().map((scope) => `${scope}:${user.clearance[scope]}`).join(",");
}

/** Matching is only for a capture user, and only while switched on. For anyone else nothing is read or written. */
async function maySeeMatching(context: MatchingContext): Promise<boolean> {
  return context.switchedOn && mayUseCapture(await context.reader.user());
}

/** The user's live opt-in rows. There is normally one; a decision archives all it finds. */
async function liveOptIns(reader: RegisterReader): Promise<ConnectorResult<StoredRecord[]>> {
  const listed = await reader.listAll("calendar-opt-in", { where: { user: reader.request.caller.objectId }, pageSize: 100 });
  return listed.ok ? success(listed.value.rows) : listed.failure;
}

/**
 * The writes of one new decision: the new row; every older row archived; for "on" a new, empty read point; for "off"
 * the read point the user can still read, emptied and archived (FR-007).
 */
async function writesOf(context: MatchingContext, optInId: string, decision: "on" | "off", recordedBy: WrittenBy): Promise<ConnectorResult<ChangeSetWrite[]>> {
  const { reader, now } = context;
  const user = await reader.user();
  const older = await liveOptIns(reader);
  if (older.status === "failure") return older;
  const writes: ChangeSetWrite[] = [{
    action: "create", table: "calendar-opt-in", id: optInId,
    // Hub-wide and general, so the owner can always read their newest row after a move (DEC-F018-27).
    fields: {
      user: user.hubUserId, decision, decidedAt: now.toISOString(), recordedBy,
      decidedUnderAccess: decidedUnderAccessOf(user), scope: "hub-wide", sensitivity: "general",
    },
  }];
  for (const row of older.value) {
    writes.push({ action: "update", table: "calendar-opt-in", id: row.id, version: row.version, changes: { state: "archived" } });
  }
  if (decision === "on") {
    writes.push({
      action: "create", table: "calendar-read-point", id: randomUUID(),
      fields: { user: user.hubUserId, optIn: optInId, readUpTo: null, failedRuns: 0, ...captureAccessOf(user) },
    });
    return success(writes);
  }
  const readPoint = await ownReadPoint(reader.request);
  if (readPoint.status === "failure") return readPoint;
  if (readPoint.value !== undefined) {
    const { id, version } = readPoint.value;
    writes.push({ action: "update", table: "calendar-read-point", id, version, changes: { readUpTo: null, state: "archived" } });
  }
  return success(writes);
}

/** Writes one decision, all or nothing, with its audit entry before the store is asked (FR-006). */
async function writeDecision(context: MatchingContext, decision: "on" | "off", recordedBy: WrittenBy): Promise<ConnectorResult<MatchingDecision>> {
  const { reader, now } = context;
  const optInId = randomUUID();
  const writes = await writesOf(context, optInId, decision, recordedBy);
  if (writes.status === "failure") return writes;
  const [first] = writes.value;
  const written = await withChangeLogged<unknown>(reader.request, {
    operation: "calendarDecision", action: "create", storeTable: storeTableOf("calendar-opt-in"), id: undefined,
    // The store takes a change set of 2 or more; a decision with nothing to archive is one plain create.
    call: () => (writes.value.length === 1 && first.action === "create"
      ? reader.request.store.createRecord(first.table, first.fields, first.id)
      : reader.applyChangeSet(writes.value)),
    newIdOf: () => optInId,
  });
  if (written.status === "failure") return written;
  return success<MatchingDecision>(decision === "on" ? { state: "on", optInId, since: now.toISOString() } : OFF);
}

/**
 * Whether matching is on for the signed-in user now (data-model §3). On only when the newest row says on and was
 * written under the access the user holds now. Where the newest row is an "on" made under other access, or there is
 * no row to read, the hub writes an "off" row before it answers (G2 condition R1).
 */
export async function currentDecision(context: MatchingContext): Promise<ConnectorResult<MatchingDecision>> {
  if (!(await maySeeMatching(context))) return success(OFF);
  const newest = await ownOptInDecision(context.reader.request);
  if (newest.status === "failure") return newest;
  const row = newest.value;
  if (row === undefined) return writeDecision(context, "off", "no_readable_record");
  if (row.decision !== "on") return success(OFF);
  if (row.decidedUnderAccess !== decidedUnderAccessOf(await context.reader.user())) {
    return writeDecision(context, "off", "access_changed");
  }
  return success<MatchingDecision>({ state: "on", optInId: row.id, since: String(row.decidedAt) });
}

/**
 * The user's own decision. Nothing is written while matching is not switched on, or for a user without capture; both
 * answer off. A caller that must tell "not switched on" apart asks the switch first.
 */
export async function setDecision(context: MatchingContext, decision: "on" | "off"): Promise<ConnectorResult<MatchingDecision>> {
  if (!(await maySeeMatching(context))) return success(OFF);
  return writeDecision(context, decision, "user");
}
