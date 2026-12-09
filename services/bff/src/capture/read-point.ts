// How far the calendar has been read for the current opt-in, and how many runs in a row have failed (FR-009, BRU-12;
// data-model §4). It is a stored row, so a restarted backend carries on from where it was.
import { randomUUID } from "node:crypto";
import { createSuccessResult, type ConnectorResult } from "../../../../connectors/shared/result";
import { withChangeLogged } from "../access/access-logging-steps";
import { storeTableOf } from "../access/record-facts";
import type { RegisterReader } from "../register/register-reads";
import { captureAccessOf } from "./capture-access";
import { raiseCaptureAlert, type CaptureRecording } from "./capture-logging";
import { ownReadPoint } from "./capture-records";

const FAILED_RUNS_BEFORE_ALERT = 3;

export interface ReadPoint {
  id: string;
  version: string;
  /** Null until a first window has been read: matching then starts at the opt-in time. */
  readUpTo: string | null;
  failedRuns: number;
}

const success = <Value>(value: Value) => createSuccessResult({ operation: "readPoint", value });

/** The read point of this opt-in. One is created if the user can read none, as after a change of team. */
export async function openReadPoint(reader: RegisterReader, optInId: string): Promise<ConnectorResult<ReadPoint>> {
  const found = await ownReadPoint(reader.request, optInId);
  if (found.status === "failure") return found;
  const row = found.value;
  if (row) {
    const readUpTo = typeof row.readUpTo === "string" ? row.readUpTo : null;
    return success({ id: row.id, version: row.version, readUpTo, failedRuns: Number(row.failedRuns ?? 0) });
  }
  const user = await reader.user();
  const id = randomUUID();
  const fields = { user: user.hubUserId, optIn: optInId, readUpTo: null, failedRuns: 0, ...captureAccessOf(user) };
  const created = await withChangeLogged(reader.request, {
    operation: "calendarReadPoint", action: "create", storeTable: storeTableOf("calendar-read-point"), id: undefined,
    newIdOf: () => id, call: () => reader.request.store.createRecord("calendar-read-point", fields, id),
  });
  if (created.status === "failure") return created;
  return success({ id, version: created.value.version, readUpTo: null, failedRuns: 0 });
}

export function saveReadPoint(reader: RegisterReader, readPoint: ReadPoint): Promise<ConnectorResult<unknown>> {
  const { id, version, readUpTo, failedRuns } = readPoint;
  return withChangeLogged<unknown>(reader.request, {
    operation: "calendarReadPoint", action: "edit", storeTable: storeTableOf("calendar-read-point"), id,
    call: () => reader.request.store.updateRecord("calendar-read-point", id, version, { readUpTo, failedRuns }),
  });
}

/** Stores one more failed run, and tells support when it is the third in a row: once for each such streak. */
export async function countFailedRun(recording: CaptureRecording, readPoint: ReadPoint): Promise<void> {
  const failedRuns = readPoint.failedRuns + 1;
  const saved = await saveReadPoint(recording.reader, { ...readPoint, failedRuns });
  if (saved.status === "failure" || failedRuns !== FAILED_RUNS_BEFORE_ALERT) return;
  await raiseCaptureAlert(recording, {
    flow: "capture-matching", reason: "calendar_unavailable", record: { table: "srih_calendarreadpoint", id: readPoint.id },
    occurrence: recording.now.toISOString(), ...captureAccessOf(await recording.reader.user()),
  });
}
