// F-033 T052 (FR-016, NFR-001, NFR-DAT-01, FS-ACC-08; threat T-09): how the migration doors record what they did. Every change a migration
// door makes (start, check, steward action, load, merge, sign-off) writes its access-log entry before the store call, through F-006's
// `withChangeLogged`, and then queues one `record.change` security event for the acting user. A refusal is logged by F-006's `refuse`.
// This is the same shape capture uses (capture-logging.ts); the entries and events carry the user, time, table and record id and never
// the content of a row. The writes use the signed-in steward's own identity: no service identity is used here.
import type { ConnectorResult } from "../../../../connectors/shared/result";
import type { TableName } from "../../../../packages/canonical-model/types";
import { buildSecurityEvent } from "../../../../packages/security-domain/src/events/security-event";
import type { SecurityEventOutbox, SensitivityLevel } from "../../../../packages/security-domain/src/ports";
import { withChangeLogged } from "../access/access-logging-steps";
import { storeTableOf } from "../access/record-facts";
import { BFF_DOOR } from "../access/refusal-log";
import type { RegisterReader } from "../register/register-reads";

export interface MigrationRecording {
  reader: RegisterReader;
  /** F-008's outbox. Without one, a diagnostic says the event was not sent. */
  securityEvents?: SecurityEventOutbox;
  now: Date;
}

/** One change a migration door makes. */
export interface MigrationChange<T> {
  /** The `session-` steps are the knowledge session doors' (F-033 T084 to T086); their audit operation is `knowledge.<step>`. */
  step: "start" | "check" | "act" | "load" | "merge" | "sign-off" | "session-create" | "session-step" | "session-document" | "session-propose" | "session-decide";
  action: "create" | "edit";
  table: TableName;
  /** The record changed. For a create it is the id the caller chose, so the entry written after the create can name it. */
  id: string;
  scope: string;
  sensitivity: SensitivityLevel;
  /** The store write itself. It runs only after the audit entry is written. */
  call: () => Promise<ConnectorResult<T>>;
}

/**
 * Makes one change with its audit entry and its `record.change` event. If the audit entry cannot be written nothing is changed and the
 * result is `log_unavailable`. The event is queued after the change, so a queue that fails is only a diagnostic (the change has happened).
 */
export async function withMigrationChangeRecorded<T>(recording: MigrationRecording, change: MigrationChange<T>): Promise<ConnectorResult<T>> {
  const { step, action, table, id, scope, sensitivity, call } = change;
  const { request } = recording.reader;
  const isCreate = action === "create";
  const result = await withChangeLogged(request, {
    operation: `${step.startsWith("session-") ? "knowledge" : "migration"}.${step}`, action, storeTable: storeTableOf(table), call,
    id: isCreate ? undefined : id, newIdOf: isCreate ? () => id : undefined,
  });
  if (result.status === "failure") return result;
  const time = recording.now.toISOString();
  try {
    if (recording.securityEvents === undefined) throw new Error("No security event outbox.");
    const event = buildSecurityEvent({
      time, source: "srih-hub", user: request.caller.objectId, type: "record.change", scope, sensitivity,
      record: { table: storeTableOf(table), id }, result: "allowed", detail: `step=${step};door=${BFF_DOOR};requestId=${request.caller.requestId}`,
    });
    // One event per step and record: the same step sent again (a repeated load call) is queued once.
    await recording.securityEvents.insert(`migration:${id}:${step}`, event, time);
  } catch {
    request.dependencies.diagnostics.record("event_send_failed", request.caller.requestId);
  }
  return result;
}
