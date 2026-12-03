// Which audit event each documents-mock operation records, and the call to the SYS-010 recorder (FR-034, FS-ACC-08,
// DEC-F007-18; mock-specification.md "Audit events"). Only a call the mock carried out records an event; a refused or
// faulted call records none. A run started without `auditRunId` records nothing.
import type { MockRunManager } from "../shared/run-manager";
import { recordDocumentAuditEvent, registerRunCreatedDocument, type DocumentAuditOperation } from "../sys-010-audit-labels/audit-recorder";

/** The operations that record an event, and the F-008 operation each maps to. */
const OPERATION_EVENTS: Readonly<Record<string, DocumentAuditOperation>> = {
  getItem: "FileAccessed",
  getItemContent: "FileDownloaded",
  uploadSmallFile: "FileModified",
  updateListItemFields: "FileModified",
  copyItem: "FileModified",
  moveItem: "FileModified",
  deleteItem: "FileModified",
};

export interface AuditedCall {
  operation: string;
  requestId: string;
  personaId: string;
  /** The file the call acted on; a folder read records nothing. */
  file: { id: string; driveScope: string; sensitivityLabelId: string | undefined } | undefined;
  at: Date;
}

/** Records the event of a call the mock carried out, when the run is linked to a SYS-010 run. */
export function recordAuditEventFor(manager: MockRunManager, auditRunId: string | undefined, call: AuditedCall): void {
  const operation = OPERATION_EVENTS[call.operation];
  if (!auditRunId || !operation || !call.file) return;
  recordDocumentAuditEvent(manager, auditRunId, {
    requestId: call.requestId,
    operation,
    personaId: call.personaId,
    objectId: call.file.id,
    scope: call.file.driveScope,
    sensitivityLabelId: call.file.sensitivityLabelId,
    at: call.at,
  });
}

/** Makes a file the run created known to the linked SYS-010 run, so its label can be applied there (T099). */
export function shareNewFileWith(manager: MockRunManager, auditRunId: string | undefined, file: { driveId: string; id: string }): void {
  if (auditRunId) registerRunCreatedDocument(manager, auditRunId, { driveId: file.driveId, itemId: file.id });
}
