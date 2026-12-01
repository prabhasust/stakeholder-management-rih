// CON-12 (connector-specifications.md): the Microsoft 365 audit log and the document labels.
import type { SecurityEventType } from "./records";

export interface AuditWindow {
  start: string;
  end: string;
}

/** One audit record as the connector hands it over, with the tool's names already mapped to hub terms. */
export interface AuditRecord {
  id: string;
  at: string;
  operation: string;
  eventType: SecurityEventType;
  userId: string;
  objectId: string;
  sensitivityLabelId?: string;
  siteUrl?: string;
}

export interface SensitivityLabelInfo {
  id: string;
  name: string;
}

export interface RetentionLabelInfo {
  id: string;
  displayName: string;
}

export interface DocumentRef {
  driveId: string;
  itemId: string;
}

export interface DocumentLabels {
  sensitivityLabelId: string | undefined;
  retentionLabelName: string | undefined;
}

export interface AuditLabelsPort {
  readAuditEvents(window: AuditWindow): Promise<AuditRecord[]>;
  listSensitivityLabels(): Promise<SensitivityLabelInfo[]>;
  listRetentionLabels(): Promise<RetentionLabelInfo[]>;
  applyLabels(document: DocumentRef, sensitivityLabelId: string, retentionLabelName: string): Promise<void>;
  readLabels(document: DocumentRef): Promise<DocumentLabels>;
}
