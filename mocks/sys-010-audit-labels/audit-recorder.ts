// The audit-event recorder (F-007, DEC-F007-18; specs/007-document-store-connector/mock-specification.md "Audit events").
// SharePoint feeds the Microsoft 365 audit log, which CON-12 reads; in simulated mode the documents mock stands in for
// that feed by writing one event, in F-008's AuditLogRecord shape, into the SYS-010 mock's store for a run. The SYS-010
// label route calls the same recorder when a document's label changes. A document the documents mock makes during a
// run is also made known to the SYS-010 store, so its label can be applied (T099). Nothing is written to a file.
// This is an additive change to F-008's mock: its contract and its seeded rows are unchanged.
import type { MockRunManager } from "../shared/run-manager";
import type { AuditLabelsState, WireRecord } from "./state";

/** F-008's operations that a document event maps to (mock-specification.md: other SharePoint operations map to FileModified). */
export type DocumentAuditOperation = "FileAccessed" | "FileDownloaded" | "FileModified";

export interface DocumentAuditEvent {
  /** The caller's `client-request-id`; the event id is `DOC-{requestId}-{nn}`, so CON-12 returns it in `AuditRecord.id`. */
  requestId: string;
  operation: DocumentAuditOperation;
  /** The caller persona; the event names its synthetic directory id, never a user principal name. */
  personaId: string;
  objectId: string;
  scope: string;
  sensitivityLabelId?: string;
  at: Date;
}

// Who may read these events in the audit log: the same two personas as F-008's ordinary audit rows.
const PERMITTED_VIEWERS = ["MOCK-READONLY-PERSONA", "MOCK-TEST-PERSONA"] as const;
const MAX_ID_LENGTH = 64;

type StateLookup = (runId: string) => AuditLabelsState | undefined;
const lookups = new WeakMap<MockRunManager, StateLookup>();

/** Called when the SYS-010 mock is mounted, so a mock on the same run manager can find a run's audit store. */
export function registerAuditStateLookup(manager: MockRunManager, lookup: StateLookup): void {
  lookups.set(manager, lookup);
}

/** The synthetic directory id of a persona, in F-008's `userId` pattern (letters, digits and hyphens). */
export function directoryIdOf(personaId: string): string {
  return `DIR-SIM-${personaId}`.replace(/[^A-Za-z0-9-]/g, "-").slice(0, MAX_ID_LENGTH);
}

/**
 * Records one event in the SYS-010 store of `auditRunId`. Returns false, and records nothing, when no SYS-010 mock is
 * mounted on this manager or the run is not a SYS-010 run.
 */
export function recordDocumentAuditEvent(manager: MockRunManager, auditRunId: string, event: DocumentAuditEvent): boolean {
  const state = lookups.get(manager)?.(auditRunId);
  if (!state) return false;
  const prefix = `DOC-${event.requestId}-`;
  const sequence = state.addedAuditEvents().filter((added) => String(added.record.id).startsWith(prefix)).length + 1;
  const wire: WireRecord = {
    id: `${prefix}${String(sequence).padStart(2, "0")}`.slice(0, MAX_ID_LENGTH),
    auditLogRecordType: "SimulatedAuditRecord",
    operation: event.operation,
    service: "SharePoint",
    userId: directoryIdOf(event.personaId),
    objectId: event.objectId,
    auditData: {
      ...(event.sensitivityLabelId ? { SensitivityLabelId: event.sensitivityLabelId } : {}),
      SiteUrl: `https://simulated.invalid/sites/${event.scope || "hub"}`,
    },
  };
  state.appendAuditEvent(wire, event.at.getTime(), PERMITTED_VIEWERS);
  return true;
}

/**
 * Tells the SYS-010 store of `auditRunId` about a document the documents mock made during the run (T099), so CON-12
 * can label it. Returns false when no SYS-010 mock is mounted on this manager or the run is not a SYS-010 run.
 */
export function registerRunCreatedDocument(manager: MockRunManager, auditRunId: string, document: { driveId: string; itemId: string }): boolean {
  const state = lookups.get(manager)?.(auditRunId);
  if (!state) return false;
  state.addRunCreatedDocument(document.driveId, document.itemId, PERMITTED_VIEWERS);
  return true;
}

/** The events added to a SYS-010 run's store, for tests (T-MCK-09); empty when there is none. */
export function addedAuditEventsOf(manager: MockRunManager, runId: string): Array<{ record: WireRecord; permittedViewers: readonly string[] }> {
  return lookups.get(manager)?.(runId)?.addedAuditEvents() ?? [];
}
