// CON-12 mapping: the tool's audit records and label bodies to the hub's forms and back (FR-026, FR-027, SIM-CON-07).
// A body that is not in the declared form is bad data and is never used in part. What is sent holds only the fields
// whose class the tool may receive; any other is dropped and named, never sent (CF-08).
import type { DocumentLabels, AuditRecord, AuditWindow, LabelChange, SecurityEventType } from "../../packages/security-domain/src/ports";
import { filterDataClasses } from "../shared/data-class-filter";
import { ConnectorFailure } from "./failure";
import { APPROVED_DATA_CLASSES } from "./limits";

/** The tool's operation words and the hub event type each one becomes (FR-016). */
export const AUDIT_OPERATIONS: Record<string, SecurityEventType> = {
  FileAccessed: "record.read",
  FileModified: "record.change",
  FileDownloaded: "record.export",
  SharingSet: "permission.change",
  SiteCollectionAdminAdded: "admin.action",
};

const AUDIT_QUERY_NAME = "srih-audit-forward";
const DIRECTORY_IDENTIFIER = /^[A-Za-z0-9-]{1,64}$/;
const RECORD_FIELDS = ["id", "createdDateTime", "auditLogRecordType", "operation", "service", "userId", "objectId", "auditData"];
const AUDIT_DATA_FIELDS = ["SensitivityLabelId", "SiteUrl"];

/** The data class of each field CON-12 sends in a label change (data-model.md section 6). */
const ASSIGN_FIELD_CLASSES: Record<string, string> = {
  sensitivityLabelId: "general",
  assignmentMethod: "general",
  justificationText: "general",
};

type Raw = Record<string, unknown>;

function isObject(value: unknown): value is Raw {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function bad(): never {
  throw new ConnectorFailure("bad_data");
}

function text(value: unknown, maxLength: number): string {
  return typeof value === "string" && value.length > 0 && value.length <= maxLength ? value : bad();
}

function hasOnly(value: Raw, allowed: readonly string[]): void {
  if (Object.keys(value).some((key) => !allowed.includes(key))) bad();
}

/** Reads one audit record in the tool's form. Anything but exactly the declared fields in their declared form is bad data (FR-026). */
export function fromWireAuditRecord(wire: unknown): AuditRecord {
  if (!isObject(wire)) return bad();
  hasOnly(wire, RECORD_FIELDS);
  const auditData = wire.auditData;
  if (!isObject(auditData)) return bad();
  hasOnly(auditData, AUDIT_DATA_FIELDS);

  const operation = text(wire.operation, 64);
  const eventType = AUDIT_OPERATIONS[operation];
  if (eventType === undefined) return bad();
  const at = text(wire.createdDateTime, 40);
  if (Number.isNaN(Date.parse(at))) return bad();
  const userId = text(wire.userId, 64);
  // The tool's user principal name is never wanted: the record names a directory identifier only.
  if (!DIRECTORY_IDENTIFIER.test(userId)) return bad();

  return {
    id: text(wire.id, 64),
    at,
    operation,
    eventType,
    userId,
    objectId: text(wire.objectId, 128),
    ...(auditData.SensitivityLabelId === undefined ? {} : { sensitivityLabelId: text(auditData.SensitivityLabelId, 64) }),
    ...(auditData.SiteUrl === undefined ? {} : { siteUrl: text(auditData.SiteUrl, 256) }),
    recordType: text(wire.auditLogRecordType, 64),
    service: text(wire.service, 32),
  };
}

/** The tool's form of a record: the inverse of `fromWireAuditRecord`, so a test can see that nothing is lost. */
export function toWireAuditRecord(record: AuditRecord): Raw {
  if (record.recordType === undefined || record.service === undefined) {
    throw new Error("A record read through CON-12 always carries its record type and service");
  }
  return {
    id: record.id,
    createdDateTime: record.at,
    auditLogRecordType: record.recordType,
    operation: record.operation,
    service: record.service,
    userId: record.userId,
    objectId: record.objectId,
    auditData: {
      ...(record.sensitivityLabelId === undefined ? {} : { SensitivityLabelId: record.sensitivityLabelId }),
      ...(record.siteUrl === undefined ? {} : { SiteUrl: record.siteUrl }),
    },
  };
}

/** The body that starts an audit query: the window and a fixed name, nothing else (FR-017). */
export function toWireAuditQuery(window: AuditWindow): { displayName: string; filterStartDateTime: string; filterEndDateTime: string } {
  return { displayName: AUDIT_QUERY_NAME, filterStartDateTime: window.start, filterEndDateTime: window.end };
}

export interface WireBody {
  wire: Raw;
  /** Names of fields dropped because their class may not be sent. Names only, never values. */
  omittedFieldNames: string[];
}

/** The body of an assign call. A field the caller added that the tool may not receive is dropped and named. */
export function toWireAssignLabel(change: LabelChange & Raw): WireBody {
  if (change.sensitivityLabelId === undefined) throw new Error("A sensitivity label change names the label");
  // The retention label travels in its own call, so it is not an omitted field here.
  const { retentionLabelName: _retention, ...fieldsOfThisCall } = change;
  const filtered = filterDataClasses({
    value: { ...fieldsOfThisCall, assignmentMethod: "standard" },
    approvedDataClasses: ASSIGN_FIELD_CLASSES,
    targetApprovedDataClasses: APPROVED_DATA_CLASSES,
    processingLocation: "Australia",
  });
  return { wire: filtered.value, omittedFieldNames: filtered.omittedFieldNames };
}

/** The body of a retention label call: the label's name only. */
export function toWireRetentionLabel(name: string): { name: string } {
  return { name };
}

/** Reads a document's labels from the extract reply and the retention reply (the latter is absent when the file has none). */
export function fromWireDocumentLabels(extractReply: unknown, retentionReply: unknown): DocumentLabels {
  if (!isObject(extractReply) || !Array.isArray(extractReply.labels)) return bad();
  const [first] = extractReply.labels as unknown[];
  let sensitivityLabelId: string | undefined;
  if (first !== undefined) {
    if (!isObject(first)) return bad();
    sensitivityLabelId = text(first.sensitivityLabelId, 64);
  }
  let retentionLabelName: string | undefined;
  if (retentionReply !== undefined) {
    if (!isObject(retentionReply)) return bad();
    retentionLabelName = text(retentionReply.name, 64);
  }
  return { sensitivityLabelId, retentionLabelName };
}
