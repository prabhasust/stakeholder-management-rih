// How capture records what it did (FR-043, FR-045, BRU-12; contracts/capture-ports.md §4). Every capture door goes
// through these three functions: a change to an item, a read that returns capture records, and a support alert.
// Nothing here ever carries a subject, a note, an address or any other content.
import type { ConnectorFailureResult, ConnectorResult } from "../../../../connectors/shared/result";
import { buildSecurityEvent } from "../../../../packages/security-domain/src/events/security-event";
import type { SecurityEventOutbox, SensitivityLevel } from "../../../../packages/security-domain/src/ports";
import { loggedAsOneRead, withChangeLogged } from "../access/access-logging-steps";
import { storeTableOf } from "../access/record-facts";
import { BFF_DOOR } from "../access/refusal-log";
import type { RegisterReader } from "../register/register-reads";

export interface CaptureRecording {
  reader: RegisterReader;
  /** F-008's outbox. Without one, a diagnostic says the event was not sent. */
  securityEvents?: SecurityEventOutbox;
  now: Date;
}

/** One step in the life of a capture item. Each happens once. */
export interface CaptureChange<T> {
  step: "created" | "marked_cancelled" | "confirmed" | "closed" | "dismissed" | "proposal_claimed" | "proposal_stored" | "proposal_released" | "followups_finished";
  action: "create" | "edit";
  itemId: string;
  scope: string;
  sensitivity: SensitivityLevel;
  /** The store write itself. It runs only after the audit entry is written. */
  call: () => Promise<ConnectorResult<T>>;
}

/** A failure that support must hear about (BRU-12), naming the row and the reason and nothing else. */
export interface CaptureAlert {
  flow: string;
  reason: string;
  record: { table: string; id: string };
  scope: string;
  sensitivity: SensitivityLevel;
  /** For a failure that can stop and come back on the same row: tells one time from the next. */
  occurrence?: string;
}

type EventFields = Pick<Parameters<SecurityEventOutbox["insert"]>[1], "type" | "scope" | "sensitivity" | "record" | "result" | "detail">;

/**
 * Queues one event for the acting user. The change or failure it reports has already happened, so an event that cannot
 * be queued is only a diagnostic, as F-006 does for its own events.
 */
async function queueEvent(recording: CaptureRecording, eventKey: string, fields: EventFields): Promise<void> {
  const { caller, dependencies } = recording.reader.request;
  const time = recording.now.toISOString();
  try {
    const event = buildSecurityEvent({ time, source: "srih-hub", user: caller.objectId, ...fields });
    if (recording.securityEvents === undefined) throw new Error("No security event outbox.");
    await recording.securityEvents.insert(eventKey, event, time);
  } catch {
    dependencies.diagnostics.record("event_send_failed", caller.requestId);
  }
}

/**
 * Makes a change to a capture item with its audit entry and its `record.change` event. If the audit entry cannot be
 * written, nothing is changed and the reply is log_unavailable.
 */
export async function withCaptureChangeRecorded<T>(recording: CaptureRecording, change: CaptureChange<T>): Promise<ConnectorResult<T>> {
  const { step, action, itemId, scope, sensitivity, call } = change;
  const { request } = recording.reader;
  const isCreate = action === "create";
  const result = await withChangeLogged(request, {
    operation: `capture.${step}`, action, storeTable: storeTableOf("capture-item"), call,
    // The caller chooses a new item's id, so the entry written after the create can name it.
    id: isCreate ? undefined : itemId, newIdOf: isCreate ? () => itemId : undefined,
  });
  if (result.status === "failure") return result;
  await queueEvent(recording, `capture:${itemId}:${step}`, {
    type: "record.change", scope, sensitivity, record: { table: "srih_captureitem", id: itemId }, result: "allowed",
    detail: `step=${step};door=${BFF_DOOR};requestId=${request.caller.requestId}`,
  });
  return result;
}

/** Raises the alert once for a row, a reason and an occurrence, however often the failure is seen again. */
export async function raiseCaptureAlert(recording: CaptureRecording, alert: CaptureAlert): Promise<void> {
  const { flow, reason, record, scope, sensitivity, occurrence } = alert;
  const eventKey = [`capture-alert:${record.id}:${reason}`, ...(occurrence === undefined ? [] : [occurrence])].join(":");
  await queueEvent(recording, eventKey, {
    type: "flow.failed", scope, sensitivity, record, result: "failed",
    // F-008 refuses a `reason` key, so the reason code travels as the step that failed.
    detail: `step=${reason};flowId=${flow}`,
  });
}

/**
 * Runs the reads of one request and writes their one access-log entry before the reply (F-006 `loggedAsOneRead`).
 * One difference: F-006 may keep the entry of a general read for later and answer anyway (AM-14). FR-045 does not
 * allow that for capture, so for this request no read entry is held and a log that is down gives log_unavailable.
 */
export async function asOneCaptureRead<Reply>(
  reader: RegisterReader, operation: string, read: () => Promise<Reply>, isSent: (reply: Reply) => boolean,
): Promise<Reply | ConnectorFailureResult> {
  const { request } = reader;
  const shared = request.dependencies;
  const { accessLog } = shared;
  // A copy for this request only: the dependencies are shared by every request. A change made during the read keeps
  // F-006's holding of its entry, because that change has already happened.
  request.dependencies = {
    ...shared,
    accessLog: {
      write: (entry) => accessLog.write(entry),
      hold: (entry) => (entry.action === "read" ? { held: false } : accessLog.hold(entry)),
      query: (reviewer, query, page) => accessLog.query(reviewer, query, page),
    },
  };
  try {
    return await loggedAsOneRead(request, operation, read, isSent);
  } finally {
    request.dependencies = shared;
  }
}
