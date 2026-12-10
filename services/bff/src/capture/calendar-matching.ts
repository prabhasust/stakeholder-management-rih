// Calendar matching: the on or off decision, and the run the session tick asks for (FR-006 to FR-009, NFR-PRV-03;
// data-model §3 and §4; ADR-F018-02). One row is one decision and is never edited: a new decision, the user's or the
// hub's, is a new row, and the same change set archives the older ones. Every caller asks `currentDecision`, so an old
// "on" cannot be used by a path that forgot a rule. The run's parts: cancelled-meetings.ts, meeting-windows.ts,
// meeting-offer.ts and read-point.ts.
import { randomUUID } from "node:crypto";
import type { ChangeSetWrite, StoredRecord } from "../../../../connectors/record-store/port";
import {
  createFailureResult, createSuccessResult, type ConnectorFailureResult, type ConnectorResult,
} from "../../../../connectors/shared/result";
import type { UserAccess } from "../../../../packages/access-model";
import type { SecurityEventOutbox } from "../../../../packages/security-domain/src/ports";
import { withChangeLogged } from "../access/access-logging-steps";
import { storeTableOf } from "../access/record-facts";
import type { UserCalendar } from "../outlook/calendar-gateway";
import type { RegisterReader } from "../register/register-reads";
import { markCancelledMeetings } from "./cancelled-meetings";
import { captureAccessOf, mayUseCapture } from "./capture-access";
import { isRunHeld, withRunLock } from "./capture-locks";
import { asOneCaptureRead } from "./capture-logging";
import { ownOptInDecision, ownReadPoint } from "./capture-records";
import { CalendarUnreadable, fromStore, OptedOut, StoreFailed, type MatchingRun } from "./matching-run";
import { readNewMeetings } from "./meeting-windows";
import { countFailedRun, openReadPoint, saveReadPoint, type ReadPoint } from "./read-point";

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

export interface RunContext extends MatchingContext {
  /** The user's sign-in address, which is their address on a meeting. */
  userAddress: string;
  /** The user's own calendar. Without one, a run answers that the calendar failed. */
  calendar?: UserCalendar;
  securityEvents?: SecurityEventOutbox;
}

export type RunOutcome =
  /** The contract's MatchingRun. */
  | { kind: "ran"; state: "off" | "ran" | "running" | "partly_read"; offered: number }
  | { kind: "calendar_failed"; cause: ConnectorFailureResult }
  /** The record store or the access log failed. */
  | { kind: "failed"; failure: ConnectorFailureResult };

const ran = (state: Extract<RunOutcome, { kind: "ran" }>["state"], offered: number): RunOutcome =>
  ({ kind: "ran", state, offered });

/** Throws `OptedOut` unless `optInId` is still the user's current opt-in. */
async function assertStillOn(context: RunContext, optInId: string): Promise<void> {
  const decision = fromStore(await currentDecision(context));
  if (decision.state !== "on" || decision.optInId !== optInId) throw new OptedOut();
}

/** What an early stop means for the reply. After opting out, nothing more is written. */
async function outcomeOfStop(run: MatchingRun, readPoint: ReadPoint | undefined, stop: unknown): Promise<RunOutcome> {
  if (stop instanceof OptedOut) return ran("off", run.offered);
  if (stop instanceof StoreFailed) return { kind: "failed", failure: stop.failure };
  if (!(stop instanceof CalendarUnreadable)) throw stop;
  if (readPoint) await countFailedRun(run, readPoint);
  return { kind: "calendar_failed", cause: stop.failure };
}

/** One run under a current opt-in: first the cancellations, then every meeting that has ended since last time. */
async function runUnder(run: MatchingRun, optInId: string, optedInAt: string): Promise<RunOutcome> {
  let readPoint: ReadPoint | undefined;
  try {
    readPoint = fromStore(await openReadPoint(run.reader, optInId));
    await markCancelledMeetings(run);
    const readToTheEnd = await readNewMeetings(run, readPoint, optedInAt);
    await run.stillOn();
    fromStore(await saveReadPoint(run.reader, { ...readPoint, failedRuns: 0 }));
    return ran(readToTheEnd ? "ran" : "partly_read", run.offered);
  } catch (stop) {
    return outcomeOfStop(run, readPoint, stop);
  }
}

async function runOnce(context: RunContext): Promise<RunOutcome> {
  const decision = await currentDecision(context);
  if (decision.status === "failure") return { kind: "failed", failure: decision };
  const optIn = decision.value;
  if (optIn.state !== "on") return ran("off", 0);
  const { reader, securityEvents, now, userAddress, calendar } = context;
  if (!calendar) {
    const cause = createFailureResult({ operation: "listEvents", category: "unavailable", durationMilliseconds: 0, retryCount: 0 });
    return { kind: "calendar_failed", cause };
  }
  const run: MatchingRun = {
    reader, securityEvents, now, userAddress, calendar, offered: 0, pagesRead: 0,
    stillOn: () => assertStillOn(context, optIn.optInId),
  };
  return runUnder(run, optIn.optInId, optIn.since);
}

/**
 * The matching run of the signed-in user's session tick (FR-009). One run a user at a time; everything it reads gets
 * one access-log entry (FR-045). While matching is not switched on, or off for this user, no calendar is read.
 */
export async function runMatching(context: RunContext): Promise<RunOutcome> {
  if (!(await maySeeMatching(context))) return ran("off", 0);
  const user = context.reader.request.caller.objectId;
  if (isRunHeld(user)) return ran("running", 0);
  return withRunLock(user, async () => {
    const outcome = await asOneCaptureRead(context.reader, "runCalendarMatching", () => runOnce(context), (reply) => reply.kind === "ran");
    return "kind" in outcome ? outcome : { kind: "failed", failure: outcome };
  });
}
