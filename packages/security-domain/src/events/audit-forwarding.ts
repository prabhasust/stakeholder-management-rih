// Forwarding the Microsoft 365 audit events to the security monitoring tool, through the outbox (FR-016, FR-021).
// This code only reads audit events and queues them. It sends nothing itself: the dispatch job is the one sender,
// so an audit event follows the same no-loss path as every other event. This module imports nothing outward (ADR-005).
import type { AuditLabelsPort, AuditRecord, Clock, SecurityEvent, SecurityEventOutbox, SensitivityLevel } from "../ports";
import { enqueueSecurityEvent } from "./outbox";

/** Every event the hub sends names itself as the source, including forwarded audit events (US1-18). */
const HUB_SOURCE = "srih-hub";

/** The table name of an audit event's record: the hub holds no row for a Microsoft 365 object, so this names the kind. ASSUMPTION. */
const AUDIT_OBJECT_TABLE = "audit_object";

/**
 * Where the audit record sits in the ring-fence and how sensitive its object is. The audit record carries a
 * site address and a label id, and turning them into a scope and a level needs the site and label settings,
 * which the caller holds. Without them an event gets the scope `hub` and the level `general`. ASSUMPTION.
 */
export interface AuditEventClassifier {
  scopeOf(record: AuditRecord): string;
  sensitivityOf(record: AuditRecord): SensitivityLevel;
}

const DEFAULT_CLASSIFIER: AuditEventClassifier = {
  scopeOf: () => "hub",
  sensitivityOf: () => "general",
};

export interface AuditForwarderDependencies {
  audit: AuditLabelsPort;
  outbox: SecurityEventOutbox;
  clock: Clock;
  /** Where the very first read starts. Later reads start where the last read that worked ended. */
  firstWindowStart: Date;
  classifier?: AuditEventClassifier;
}

/** One audit record as a security event (FR-016): `result` is `allowed`, and the detail says where it came from. */
function toSecurityEvent(record: AuditRecord, classifier: AuditEventClassifier): SecurityEvent {
  return {
    time: record.at,
    source: HUB_SOURCE,
    type: record.eventType,
    user: record.userId,
    scope: classifier.scopeOf(record),
    sensitivity: classifier.sensitivityOf(record),
    record: { table: AUDIT_OBJECT_TABLE, id: record.objectId },
    result: "allowed",
    detail: `origin=m365_audit;auditId=${record.id}`,
  };
}

export function createAuditForwarder(dependencies: AuditForwarderDependencies) {
  const { audit, outbox, clock } = dependencies;
  const classifier = dependencies.classifier ?? DEFAULT_CLASSIFIER;
  // Kept here: after a restart the read begins at `firstWindowStart` again, which is safe because
  // the key `audit:<id>` makes a repeated record a duplicate in the outbox.
  let windowStart = dependencies.firstWindowStart.toISOString();

  return {
    /**
     * Reads the audit events from the last window that worked to now, and queues each one once.
     * Returns how many were newly queued. If the read fails, the error goes to the caller and the window does not move.
     */
    async forwardOnce(): Promise<number> {
      const window = { start: windowStart, end: clock.now().toISOString() };
      const records = await audit.readAuditEvents(window);

      let newlyQueued = 0;
      for (const record of records) {
        const result = await enqueueSecurityEvent(outbox, clock, `audit:${record.id}`, toSecurityEvent(record, classifier));
        if (result === "inserted") newlyQueued += 1;
      }
      windowStart = window.end;
      return newlyQueued;
    },
  };
}
